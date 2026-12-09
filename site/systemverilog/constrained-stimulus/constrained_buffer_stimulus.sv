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

class buffer_plan;
  rand bit [3:0] payload;
  rand bit [1:0] stall_cycles;

  constraint legal {
    payload >= 4'd1;
    payload <= 4'd12;
    stall_cycles <= 2'd2;
    if (stall_cycles != 2'd0)
      payload >= 4'd8;
  }
endclass

module tb;
  logic clk = 1'b0;
  logic rst = 1'b1;
  logic in_valid = 1'b0;
  logic [3:0] in_data = 4'd0;
  logic out_ready = 1'b0;
  logic in_ready, out_valid;
  logic [3:0] out_data;

  one_slot_buffer dut (
    .clk(clk), .rst(rst), .in_valid(in_valid), .in_data(in_data),
    .in_ready(in_ready), .out_valid(out_valid),
    .out_ready(out_ready), .out_data(out_data)
  );
  always #5 clk = ~clk;

  buffer_txn pending;
  int beat = 0;
  int accepted = 0, delivered = 0, rejected = 0;

  task automatic at_edge(
    input bit reset_now, offer,
    input logic [3:0] data,
    input bit permit
  );
    @(negedge clk);
    rst       = reset_now;
    in_valid  = offer;
    in_data   = data;
    out_ready = permit;
    @(posedge clk);
    beat++;
  endtask

  task automatic deliver_one(
    input logic [3:0] value_to_send,
    input int unsigned cycles_to_hold
  );
    if (pending != null)
      $fatal(1, "FAIL: previous transaction still outstanding");

    at_edge(0, 1, value_to_send, 0);
    if (in_ready !== 1'b1 || out_valid !== 1'b0)
      $fatal(1, "FAIL beat=%0d: expected acceptance into empty buffer", beat);
    pending = new(in_data, beat);
    accepted++;

    repeat (cycles_to_hold) begin
      at_edge(0, 0, 4'd0, 0);
      if (out_valid !== 1'b1 || out_data !== pending.data)
        $fatal(1, "FAIL beat=%0d: expected held data=%0d, got valid=%b data=%0d",
               beat, pending.data, out_valid, out_data);
    end

    at_edge(0, 0, 4'd0, 1);
    if (out_valid !== 1'b1 || out_data !== pending.data)
      $fatal(1, "FAIL beat=%0d: expected delivery data=%0d (accepted at beat %0d)",
             beat, pending.data, pending.accepted_at);
    $display("OUT: data=%0d waited=%0d accepted_at=%0d delivered_at=%0d",
             out_data, cycles_to_hold, pending.accepted_at, beat);
    pending = null;
    delivered++;
  endtask

  task automatic dispatch(input bit solved, input buffer_plan plan);
    if (!solved) begin
      rejected++;
      $display("REJECT: no solution; accepted remains=%0d", accepted);
    end else begin
      // Check the stimulus policy independently before driving the interface.
      case (plan.stall_cycles)
        0: if (plan.payload < 1 || plan.payload > 12)
             $fatal(1, "FAIL: illegal no-stall stimulus");
        1, 2: if (plan.payload < 8 || plan.payload > 12)
                $fatal(1, "FAIL: illegal stalled stimulus");
        default: $fatal(1, "FAIL: illegal stall length");
      endcase
      deliver_one(plan.payload, plan.stall_cycles);
    end
  endtask

  initial begin
    buffer_plan gen;
    bit solved;
    int before_reject;
    gen = new();

    at_edge(1, 0, 4'd0, 0);
    #1;
    if (out_valid !== 1'b0)
      $fatal(1, "FAIL: reset must clear out_valid");

    solved = gen.randomize() with {
      payload == 4'd10;
      stall_cycles == 2'd2;
    };
    if (!solved) $fatal(1, "FAIL: legal targeted request did not solve");
    if (gen.payload !== 4'd10 || gen.stall_cycles !== 2'd2)
      $fatal(1, "FAIL: solver did not honor targeted values");
    $display("TARGET: data=%0d wait=%0d", gen.payload, gen.stall_cycles);
    dispatch(solved, gen);

    before_reject = accepted;
    solved = gen.randomize() with {
      payload == 4'd3;
      stall_cycles == 2'd2;
    };
    if (solved) $fatal(1, "FAIL: contradictory request unexpectedly solved");
    dispatch(solved, gen);
    if (accepted != before_reject || rejected != 1)
      $fatal(1, "FAIL: rejected request was not blocked");

    repeat (4) begin
      solved = gen.randomize();
      if (!solved) $fatal(1, "FAIL: base constraints did not solve");
      dispatch(solved, gen);
    end

    at_edge(0, 0, 4'd0, 1);
    if (pending != null || out_valid !== 1'b0 ||
        accepted != 5 || delivered != 5 || rejected != 1)
      $fatal(1, "FAIL: final transfer accounting");
    $display("PASS: accepted=%0d delivered=%0d rejected=%0d",
             accepted, delivered, rejected);
    $finish;
  end

  initial begin
    #500;
    $fatal(1, "FAIL: timeout");
  end
endmodule
