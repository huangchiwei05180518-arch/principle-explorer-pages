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

module tb;
  logic clk = 1'b0;
  logic rst = 1'b1;
  logic in_valid = 1'b0;
  logic [3:0] in_data = 4'd0;
  logic out_ready = 1'b0;
  logic in_ready, out_valid;
  logic [3:0] buffer_out_data;
  logic inject_bad_output = 1'b0;
  wire [3:0] out_data = inject_bad_output ? 4'd9 : buffer_out_data;
  bit checkpoint, checkpoint_fault, stall_fault, coverage_run, coverage_target;

  one_slot_buffer dut (
    .clk(clk), .rst(rst), .in_valid(in_valid), .in_data(in_data),
    .in_ready(in_ready), .out_valid(out_valid),
    .out_ready(out_ready), .out_data(buffer_out_data)
  );
  always #5 clk = ~clk;

`ifdef ENABLE_SVA
  a_hold_output: assert property (
    @(posedge clk) disable iff (rst)
    (out_valid && !out_ready) |=> (out_valid && $stable(out_data))
  ) else $fatal(1, "SVA FAIL: stalled output changed at %0t", $time);
`endif

  logic [3:0] waiting[$];
  logic held_in = 1'b0, held_out = 1'b0;
  logic [3:0] held_in_data, held_out_data;
  int beat = 0, accepted = 0, delivered = 0, reset_dropped = 0;

  int stall_span = 0;
  int wait_one = 0, wait_many = 0, swaps = 0, wait_cancel = 0;

  task automatic observe(
    input logic r, offer,
    input logic [3:0] data,
    input logic permit
  );
    logic take_in, take_out;
    logic expected_out_valid, expected_in_ready;
    logic [3:0] old_expected;

    @(negedge clk);
    rst       = r;
    in_valid  = offer;
    in_data   = data;
    out_ready = permit;
    // Substitute a faulty output sample only in the selected demonstration.
    inject_bad_output = beat == 3 && (checkpoint_fault || stall_fault);

    @(posedge clk);
    beat++;
    if (r) begin
      if (waiting.size() != 0 && stall_span > 0) wait_cancel++;
      stall_span = 0;
      reset_dropped += waiting.size();
      $display("beat=%0d: reset drops %0d", beat, waiting.size());
      waiting.delete();
      held_in  = 1'b0;
      held_out = 1'b0;
      #1;
      if (out_valid !== 1'b0)
        $fatal(1, "FAIL beat=%0d: reset must clear out_valid", beat);
    end else begin
      if (held_in && (in_valid !== 1'b1 || in_data !== held_in_data))
        $fatal(1, "FAIL beat=%0d: input stimulus changed while waiting", beat);
`ifndef ENABLE_SVA
      if (held_out && (out_valid !== 1'b1 || out_data !== held_out_data))
        $fatal(1, "FAIL beat=%0d: stalled output changed; expected data=%0d got valid=%b data=%0d",
               beat, held_out_data, out_valid, out_data);
`endif

      // Check capacity/availability for this specific registered buffer.
      expected_out_valid = (waiting.size() != 0);
      expected_in_ready  = !expected_out_valid || out_ready;
      if (out_valid !== expected_out_valid)
        $fatal(1, "FAIL beat=%0d: expected out_valid=%b, got=%b",
               beat, expected_out_valid, out_valid);
      if (in_ready !== expected_in_ready)
        $fatal(1, "FAIL beat=%0d: expected in_ready=%b, got=%b",
               beat, expected_in_ready, in_ready);

      take_in  = in_valid && in_ready;
      take_out = out_valid && out_ready;

      // Output refers to a previously accepted word, never this edge's new one.
      if (take_out) begin
        old_expected = waiting[0];
        if (out_data !== old_expected)
          $fatal(1, "FAIL beat=%0d: expected output=%0d, got=%0d",
                 beat, old_expected, out_data);
        old_expected = waiting.pop_front();
        delivered++;
        $display("beat=%0d: OUT %0d", beat, out_data);
      end
      if (take_in) begin
        waiting.push_back(in_data);
        accepted++;
        $display("beat=%0d: IN %0d", beat, in_data);
      end

      if (take_out) begin
        if (stall_span == 1) wait_one++;
        if (stall_span >= 2) wait_many++;
        if (take_in) swaps++;
        stall_span = 0;
      end else if (out_valid && !out_ready) begin
        stall_span++;
      end

      held_in  = in_valid && !in_ready;
      held_out = out_valid && !out_ready;
      if (held_in)  held_in_data  = in_data;
      if (held_out) held_out_data = out_data;
    end
  endtask

  task automatic finish_test;
    logic [3:0] first;
    if (waiting.size() != 0) begin
      first = waiting[0];
      $fatal(1, "FAIL end: %0d unmatched input(s); first=%0d",
             waiting.size(), first);
    end
    if (accepted != delivered + reset_dropped)
      $fatal(1, "FAIL end: inconsistent transfer accounting");
    if (coverage_run) begin
      $display("BINS wait_one=%0d wait_many=%0d swaps=%0d wait_cancel=%0d",
               wait_one, wait_many, swaps, wait_cancel);
      $display("PLAN %0d/4", int'(wait_one > 0) + int'(wait_many > 0) +
               int'(swaps > 0) + int'(wait_cancel > 0));
    end
    $display("PASS: %0d edges, %0d accepted, %0d delivered, %0d reset drop",
             beat, accepted, delivered, reset_dropped);
    $finish;
  endtask

  initial begin
    checkpoint_fault = $test$plusargs("CORRUPT_SECOND");
    checkpoint = $test$plusargs("CHECKPOINT") || checkpoint_fault;
    stall_fault = $test$plusargs("STALL_FAULT");
    coverage_target = $test$plusargs("COVER_TARGET");
    coverage_run = $test$plusargs("COVERAGE") || coverage_target;

    // observe(reset, input valid, input data, output ready)
    if (checkpoint) begin
      observe(1, 0, 4'd0, 1);
      observe(0, 1, 4'd4, 1);
      observe(0, 1, 4'd4, 1);
      observe(0, 1, 4'd9, 1);
      observe(0, 0, 4'd0, 1);
      observe(0, 0, 4'd0, 1);
      finish_test();
    end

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
    if (coverage_target) begin
      observe(0, 1, 4'd6, 0); // 14: accept while the slot is empty
      observe(0, 0, 4'd0, 0); // 15: stall the output
      observe(1, 0, 4'd0, 1); // 16: cancel on reset
      observe(0, 0, 4'd0, 1); // 17: verify the slot is empty
    end
    finish_test();
  end

  initial begin
    #200;
    $fatal(1, "FAIL: timeout");
  end
endmodule
