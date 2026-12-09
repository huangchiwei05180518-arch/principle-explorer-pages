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

  // 0: new per acceptance; 1: unsafe reuse; 2: reuse + explicit snapshot.
  localparam int SNAPSHOT_MODE = 0;
  buffer_txn scratch;
  buffer_txn pending;
  logic held_in = 1'b0, held_out = 1'b0;
  logic [3:0] held_in_data, held_out_data;
  int beat = 0, accepted = 0, delivered = 0, reset_dropped = 0;

  task automatic observe(
    input logic r, offer,
    input logic [3:0] data,
    input logic permit
  );
    logic take_in, take_out;
    logic expected_out_valid, expected_in_ready;
    buffer_txn captured;

    @(negedge clk);
    rst       = r;
    in_valid  = offer;
    in_data   = data;
    out_ready = permit;

    @(posedge clk);
    beat++;
    if (r) begin
      if (pending != null) begin
        reset_dropped++;
        $display("beat=%0d: RESET cancels %0d (accepted at beat %0d)",
                 beat, pending.data, pending.accepted_at);
      end
      pending   = null;
      held_in  = 1'b0;
      held_out = 1'b0;
      #1;
      if (out_valid !== 1'b0)
        $fatal(1, "FAIL beat=%0d: reset must clear out_valid", beat);
    end else begin
      if (held_in && (in_valid !== 1'b1 || in_data !== held_in_data))
        $fatal(1, "FAIL beat=%0d: input stimulus changed while waiting", beat);
      if (held_out && (out_valid !== 1'b1 || out_data !== held_out_data))
        $fatal(1, "FAIL beat=%0d: stalled output changed; expected data=%0d got valid=%b data=%0d",
               beat, held_out_data, out_valid, out_data);

      // Check capacity/availability for this specific registered buffer.
      expected_out_valid = (pending != null);
      expected_in_ready  = !expected_out_valid || out_ready;
      if (out_valid !== expected_out_valid)
        $fatal(1, "FAIL beat=%0d: expected out_valid=%b, got=%b",
               beat, expected_out_valid, out_valid);
      if (in_ready !== expected_in_ready)
        $fatal(1, "FAIL beat=%0d: expected in_ready=%b, got=%b",
               beat, expected_in_ready, in_ready);

      take_in  = in_valid && in_ready;
      take_out = out_valid && out_ready;

      // Monitor captures the new input; scoreboard has not posted it yet.
      captured = null;
      if (take_in) begin
        if (SNAPSHOT_MODE == 0)
          captured = new(in_data, beat);
        else begin
          scratch.data = in_data;
          scratch.accepted_at = beat;
          captured = scratch;
        end
      end

      // Compare and remove the old entry before posting the new one.
      if (take_out) begin
        if (out_data !== pending.data)
          $fatal(1, "FAIL beat=%0d: expected data=%0d (accepted at beat %0d), got=%0d",
                 beat, pending.data, pending.accepted_at, out_data);
        $display("beat=%0d: OUT %0d (accepted at beat %0d)",
                 beat, out_data, pending.accepted_at);
        pending = null;
        delivered++;
      end
      if (take_in) begin
        if (SNAPSHOT_MODE == 2)
          pending = captured.snapshot();
        else
          pending = captured;
        accepted++;
        $display("beat=%0d: IN %0d", beat, in_data);
      end

      held_in  = in_valid && !in_ready;
      held_out = out_valid && !out_ready;
      if (held_in)  held_in_data  = in_data;
      if (held_out) held_out_data = out_data;
    end
  endtask

  task automatic finish_test;
    if (pending != null)
      $fatal(1, "FAIL end: unmatched data=%0d (accepted at beat %0d)",
             pending.data, pending.accepted_at);
    if (accepted != delivered + reset_dropped)
      $fatal(1, "FAIL end: inconsistent transfer accounting");
    $display("PASS: %0d edges, %0d accepted, %0d delivered, %0d reset drop",
             beat, accepted, delivered, reset_dropped);
    $finish;
  endtask

  initial begin
    if (SNAPSHOT_MODE < 0 || SNAPSHOT_MODE > 2)
      $fatal(1, "FAIL: unknown snapshot mode");
    if (SNAPSHOT_MODE != 0)
      scratch = new(4'd0, 0);

    // observe(reset, input valid, input data, output ready)
    observe(1, 0, 4'd0,  1); //  1: reset
    observe(0, 1, 4'd2,  0); //  2: empty buffer accepts 2
    observe(0, 1, 4'd9,  0); //  3: 9 offered; 2 stays
    observe(0, 1, 4'd9,  0); //  4: both sides hold
    observe(0, 1, 4'd9,  1); //  5: OUT 2 / IN 9
    observe(0, 0, 4'd0,  1); //  6: OUT 9
    observe(0, 1, 4'd12, 0); //  7: IN 12
    observe(1, 1, 4'd4,  1); //  8: reset cancels 12, no IN 4
    observe(0, 1, 4'd5,  1); //  9: IN 5
    observe(0, 0, 4'd0,  0); // 10: wait with 5
    observe(0, 1, 4'd0,  1); // 11: OUT 5 / IN 0
    observe(0, 0, 4'd0,  1); // 12: OUT 0
    observe(0, 0, 4'd0,  1); // 13: empty guard edge
    finish_test();
  end

  initial begin
    #150;
    $fatal(1, "FAIL: timeout");
  end
endmodule
