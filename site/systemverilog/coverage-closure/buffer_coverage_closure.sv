`timescale 1ns/1ps
// `define ENABLE_NATIVE_CROSS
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
  logic [3:0] out_data;

  one_slot_buffer dut (
    .clk(clk), .rst(rst), .in_valid(in_valid), .in_data(in_data),
    .in_ready(in_ready), .out_valid(out_valid),
    .out_ready(out_ready), .out_data(out_data)
  );
  always #5 clk = ~clk;

  logic [3:0] waiting[$];
  logic held_in = 1'b0, held_out = 1'b0;
  logic [3:0] held_in_data, held_out_data;
  int beat = 0, accepted = 0, delivered = 0;
  int stall_span = 0;
  int wait_one = 0, wait_many = 0, swaps = 0, wait_cancel = 0;
  int cancelled = 0;
  bit [3:0] plan_hits = 4'b0000;

`ifdef ENABLE_NATIVE_CROSS
  covergroup ending_cg with function sample(bit waited, bit reset_end);
    option.per_instance = 1;
    cp_wait: coverpoint waited {
      bins no_wait = {0};
      bins had_wait = {1};
    }
    cp_end: coverpoint reset_end {
      bins delivered = {0};
      bins via_reset = {1};
    }
    wait_by_end: cross cp_wait, cp_end {
      bins no_wait_delivered = binsof(cp_wait.no_wait) && binsof(cp_end.delivered);
      bins no_wait_reset = binsof(cp_wait.no_wait) && binsof(cp_end.via_reset);
      bins wait_delivered = binsof(cp_wait.had_wait) && binsof(cp_end.delivered);
      bins wait_reset = binsof(cp_wait.had_wait) && binsof(cp_end.via_reset);
    }
  endgroup
  ending_cg endings;
`endif

  task automatic record_end(input bit reset_end, input bit replaced);
    if (reset_end) begin
      if (stall_span > 0) wait_cancel++;
    end else begin
      if (stall_span == 1) wait_one++;
      if (stall_span >= 2) wait_many++;
      if (replaced) swaps++;
    end
`ifdef ENABLE_NATIVE_CROSS
    endings.sample(stall_span > 0, reset_end);
`endif
    stall_span = 0;
  endtask

  localparam int RANDOM_BEATS = 16;

  function automatic bit [31:0] next_rng(input bit [31:0] s);
    s = s ^ (s << 13);
    s = s ^ (s >> 17);
    s = s ^ (s << 5);
    return s;
  endfunction

  task automatic observe(
    input logic r, offer,
    input logic [3:0] data,
    input logic permit,
    output bit took_in
  );
    logic take_in, take_out;
    logic expected_out_valid, expected_in_ready;
    logic [3:0] old_expected;

    took_in = 1'b0;
    @(negedge clk);
    rst       = r;
    in_valid  = offer;
    in_data   = data;
    out_ready = permit;

    @(posedge clk);
    beat++;
    if (r) begin
      if (out_valid !== (waiting.size() != 0))
        $fatal(1, "FAIL beat=%0d: reset saw unexpected occupancy", beat);
      if (out_valid) begin
        record_end(1, 0);
        cancelled++;
      end
      waiting.delete();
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
      took_in = take_in;
      if (out_valid && !out_ready) stall_span++;

      // Output refers to a previously accepted word, never this edge's new one.
      if (take_out) begin
        old_expected = waiting[0];
        if (out_data !== old_expected)
          $fatal(1, "FAIL beat=%0d: expected output=%0d, got=%0d",
                 beat, old_expected, out_data);
        old_expected = waiting.pop_front();
        delivered++;
        record_end(0, take_in);
      end
      if (take_in) begin
        waiting.push_back(in_data);
        accepted++;
      end

      held_in  = in_valid && !in_ready;
      held_out = out_valid && !out_ready;
      if (held_in)  held_in_data  = in_data;
      if (held_out) held_out_data = out_data;
    end
  endtask

  task automatic run_suite(input bit [31:0] seed, input bit target_case);
    bit [31:0] rng;
    bit pending, took;
    logic [3:0] pending_word;

    if (seed == 0) $fatal(1, "FAIL: use a nonzero seed");
    rng = seed;
    pending = 1'b0;
    pending_word = 4'd0;
    beat = 0;
    accepted = 0;
    delivered = 0;
    cancelled = 0;
    stall_span = 0;
    wait_one = 0;
    wait_many = 0;
    swaps = 0;
    wait_cancel = 0;

    // The same six directed edges and 16 seeded edges from the prior lesson.
    observe(1, 0, 4'd0, 1, took);
    observe(0, 1, 4'd2, 0, took);
    observe(0, 1, 4'd9, 0, took);
    observe(0, 1, 4'd9, 0, took);
    observe(0, 1, 4'd9, 1, took);
    observe(0, 0, 4'd0, 1, took);
    for (int n = 1; n <= RANDOM_BEATS; n++) begin
      rng = next_rng(rng);
      if (!pending && rng[0]) begin
        pending = 1'b1;
        pending_word = rng[5:2];
      end
      observe(0, pending, pending ? pending_word : 4'd0, rng[1], took);
      if (took) pending = 1'b0;
    end

    repeat (2) begin
      observe(0, pending, pending ? pending_word : 4'd0, 1, took);
      if (took) pending = 1'b0;
    end
    if (pending || waiting.size() != 0)
      $fatal(1, "FAIL: drain incomplete");
    observe(0, 0, 4'd0, 1, took);

    if (target_case) begin
      observe(0, 1, 4'd6, 0, took); // 26: accept into the empty buffer
      observe(0, 0, 4'd0, 0, took); // 27: one observed stall
      observe(1, 0, 4'd0, 1, took); // 28: reset overrides delivery
      observe(0, 0, 4'd0, 1, took); // 29: no stale delivery
    end

    if (waiting.size() != 0 || accepted != delivered + cancelled)
      $fatal(1, "FAIL: transaction accounting");
    plan_hits |= {wait_cancel > 0, swaps > 0, wait_many > 0, wait_one > 0};
    $display("SCOREBOARD PASS seed=%0d target=%b edges=%0d in=%0d out=%0d cancelled=%0d",
             seed, target_case, beat, accepted, delivered, cancelled);
    $display("BINS wait1=%0d wait2plus=%0d swap=%0d stall_reset=%0d",
             wait_one, wait_many, swaps, wait_cancel);
  endtask

  initial begin
    bit skip_target;
    skip_target = $test$plusargs("SKIP_TARGET");
`ifdef ENABLE_NATIVE_CROSS
    endings = new();
`endif
    run_suite(32'd42, 0);
    run_suite(32'd43, 0);
    if (plan_hits !== 4'b0111)
      $fatal(1, "FAIL: expected baseline gap was not reproduced");
    $display("PLAN: 3/4 named cases; missing stall_reset");

    run_suite(32'd42, !skip_target);
    if (skip_target) begin
      if (plan_hits !== 4'b0111)
        $fatal(1, "FAIL: expected the gap to remain with +SKIP_TARGET");
      $display("PLAN: 3/4 named cases with +SKIP_TARGET; missing stall_reset");
    end else begin
      if (plan_hits !== 4'b1111)
        $fatal(1, "FAIL: targeted coverage gap still open");
      $display("PLAN: 4/4 named cases after targeted case; not exhaustive");
    end
    $finish;
  end

  initial begin
    #950;
    $fatal(1, "FAIL: timeout");
  end
endmodule
