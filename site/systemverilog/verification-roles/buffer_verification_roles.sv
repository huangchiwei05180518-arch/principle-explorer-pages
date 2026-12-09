`timescale 1ns/1ps
module one_slot_buffer (
  input  logic       clk, rst,
  input  logic       in_valid, out_ready,
  input  logic [3:0] in_data,
  output logic       in_ready, out_valid,
  output logic [3:0] out_data
);
  logic full;
  logic [3:0] slot;

  assign in_ready  = !full || out_ready;
  assign out_valid = full;
  assign out_data  = slot;

  always_ff @(posedge clk) begin
    if (rst) begin
      full <= 1'b0;
      slot <= 4'd0;
    end else if (in_valid && in_ready) begin
      full <= 1'b1;
      slot <= in_data;
    end else if (out_valid && out_ready) begin
      full <= 1'b0;
    end
  end
endmodule

class buffer_txn;
  logic [3:0] data;
  int accepted_at;

  function new(input logic [3:0] payload, input int beat_id);
    data = payload;
    accepted_at = beat_id;
  endfunction

  function buffer_txn snapshot();
    buffer_txn saved_copy;
    saved_copy = new(data, accepted_at);
    return saved_copy;
  endfunction
endclass

module tb;
  localparam int ITEMS = 2;
  localparam int SAMPLE_EDGES = 9;

  logic clk = 1'b0, rst = 1'b1;
  logic in_valid = 1'b0, out_ready = 1'b0;
  logic [3:0] in_data = 4'd0;
  logic in_ready, out_valid;
  logic [3:0] out_data;

  typedef struct packed {
    time at_ns;
    logic rst;
    logic in_valid, in_ready, out_valid, out_ready;
    logic [3:0] in_data, out_data;
  } edge_sample_t;

  mailbox #(buffer_txn) tx_link;
  mailbox #(edge_sample_t) edge_stream;
  int accepted, delivered, plan_errors, path_errors;

  one_slot_buffer dut (
    .clk(clk), .rst(rst), .in_valid(in_valid), .in_data(in_data),
    .in_ready(in_ready), .out_valid(out_valid),
    .out_ready(out_ready), .out_data(out_data)
  );
  always #5 clk = ~clk;

  initial begin
    #10 rst = 1'b0;
    #50 out_ready = 1'b1;
  end

  function automatic logic [3:0] planned_value(input int i);
    case (i)
      0: return 4'd2;
      1: return 4'd9;
      default: return 'x;
    endcase
  endfunction

  task automatic generator;
    buffer_txn item;
    #11;
    item = new(planned_value(0), 0);
    tx_link.put(item);
    #11;
    item = new(planned_value(1), 0);
    tx_link.put(item);
    #56;
    tx_link.put(null);
  endtask

  task automatic drive(input buffer_txn item);
    @(negedge clk);
    in_data = item.data;
    in_valid = 1'b1;
    do @(posedge clk); while (in_ready !== 1'b1);
  endtask

  task automatic driver;
    buffer_txn item;
    #27;
    tx_link.get(item);
    if (item == null) $fatal(1, "FAIL: missing first request");
    drive(item);
    #2;
    tx_link.get(item);
    if (item == null) $fatal(1, "FAIL: missing second request");
    drive(item);
    @(negedge clk);
    in_valid = 1'b0;
    #2;
    tx_link.get(item);
    if (item != null) $fatal(1, "FAIL: unexpected third request");
  endtask

  task automatic monitor;
    edge_sample_t sample;
    repeat (SAMPLE_EDGES) begin
      @(posedge clk);
      sample.at_ns = $time;
      sample.rst = rst;
      sample.in_valid = in_valid;
      sample.in_ready = in_ready;
      sample.in_data = in_data;
      sample.out_valid = out_valid;
      sample.out_ready = out_ready;
      sample.out_data = out_data;
      edge_stream.put(sample);
    end
  endtask

  task automatic check_plan(input edge_sample_t e, input int item_number);
    if (item_number >= ITEMS) begin
      plan_errors++;
      $display("PLAN FAIL %0d ns: extra input %0d", e.at_ns, e.in_data);
    end else if (e.in_data !== planned_value(item_number)) begin
      plan_errors++;
      $display("PLAN FAIL %0d ns: expected input=%0d got=%0d",
               e.at_ns, planned_value(item_number), e.in_data);
    end
  endtask

  task automatic scoreboard;
    edge_sample_t e;
    logic [3:0] waiting_value;
    bit waiting = 0;
    bit take_in, take_out;
    repeat (SAMPLE_EDGES) begin
      edge_stream.get(e);
      if (e.rst === 1'b1) begin
        waiting = 0;
      end else begin
        if ($isunknown({e.rst, e.in_valid, e.in_ready,
                        e.out_valid, e.out_ready}))
          $fatal(1, "FAIL %0d ns: unknown handshake control", e.at_ns);
        take_in = e.in_valid && e.in_ready;
        take_out = e.out_valid && e.out_ready;

        // Retire the old output before recording any new input on this edge.
        if (take_out) begin
          $display("%0d ns OUT %0d", e.at_ns, e.out_data);
          delivered++;
          if (!waiting) begin
            path_errors++;
            $display("DUT FAIL %0d ns: unexpected output=%0d", e.at_ns, e.out_data);
          end else if (e.out_data !== waiting_value) begin
            path_errors++;
            $display("DUT FAIL %0d ns: expected output=%0d got=%0d",
                     e.at_ns, waiting_value, e.out_data);
          end
          waiting = 0;
        end
        if (take_in) begin
          $display("%0d ns IN %0d", e.at_ns, e.in_data);
          check_plan(e, accepted);
          accepted++;
          if (waiting) begin
            path_errors++;
            $display("DUT FAIL %0d ns: second input into occupied slot", e.at_ns);
          end
          waiting_value = e.in_data;
          waiting = 1;
        end
      end
    end
    if (accepted != ITEMS) begin
      plan_errors++;
      $display("PLAN FAIL: expected %0d accepts; got %0d", ITEMS, accepted);
    end
    if (waiting || delivered != accepted) begin
      path_errors++;
      $display("DUT FAIL: unmatched hardware transaction(s)");
    end
  endtask

  initial begin
    tx_link = new(1);
    edge_stream = new();
    fork
      generator();
      driver();
      monitor();
      scoreboard();
    join
    if (tx_link.num() != 0 || edge_stream.num() != 0)
      $fatal(1, "FAIL: work remains in a mailbox");
    $display("SUMMARY: plan_errors=%0d dut_errors=%0d accepted=%0d delivered=%0d",
             plan_errors, path_errors, accepted, delivered);
    if (plan_errors != 0 || path_errors != 0)
      $fatal(1, "FAIL: verification checks did not pass");
    $display("PASS: both reference checks passed");
    $finish;
  end

  initial begin
    #100;
    $fatal(1, "FAIL: timeout");
  end
endmodule
