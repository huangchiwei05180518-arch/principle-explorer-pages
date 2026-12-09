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
  int stalls = 0, swaps = 0;

  localparam bit [31:0] SEED = 32'd42;
  localparam int RANDOM_BEATS = 16;
  bit [31:0] rng;
  bit pending = 1'b0;
  logic [3:0] pending_word = 4'd0;
  bit took, reuse;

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
      if (out_valid && !out_ready) stalls++;
      if (take_in && take_out) swaps++;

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

      held_in  = in_valid && !in_ready;
      held_out = out_valid && !out_ready;
      if (held_in)  held_in_data  = in_data;
      if (held_out) held_out_data = out_data;
    end
  endtask

  initial begin
    if (SEED == 0) $fatal(1, "FAIL: use a nonzero seed");
    rng = SEED;
    $display("CONFIG: seed=%0d random_beats=%0d", SEED, RANDOM_BEATS);

    // Directed prefix: check two consecutive stalls and a simultaneous transfer.
    observe(1, 0, 4'd0, 1, took);
    observe(0, 1, 4'd2, 0, took);
    observe(0, 1, 4'd9, 0, took);
    observe(0, 1, 4'd9, 0, took);
    observe(0, 1, 4'd9, 1, took);
    observe(0, 0, 4'd0, 1, took);
    if (stalls < 2 || swaps < 1)
      $fatal(1, "FAIL: directed prefix missed stall or simultaneous transfer");
    $display("DIRECTED: stalls=%0d simultaneous=%0d", stalls, swaps);

    for (int n = 1; n <= RANDOM_BEATS; n++) begin
      rng = next_rng(rng); // Advance once per beat, even if an offer is held.
      reuse = pending;
      if (!pending && rng[0]) begin
        pending = 1'b1;
        pending_word = rng[5:2];
      end
      $display("CAND n=%0d try=%b data=%0d ready=%b hold=%b offer=%b word=%0d",
               n, rng[0], rng[5:2], rng[1], reuse,
               pending, pending ? pending_word : 4'd0);
      observe(0, pending, pending ? pending_word : 4'd0, rng[1], took);
      if (took) pending = 1'b0;
    end

    // Finish an already offered word; never create a new offer during drain.
    repeat (2) begin
      observe(0, pending, pending ? pending_word : 4'd0, 1, took);
      if (took) pending = 1'b0;
    end
    if (pending || waiting.size() != 0)
      $fatal(1, "FAIL: drain ended with an unaccepted or undelivered word");
    observe(0, 0, 4'd0, 1, took); // Guard edge after drain.
    if (accepted != delivered)
      $fatal(1, "FAIL: accepted and delivered counts differ");
    $display("PASS: %0d edges, %0d accepted, %0d delivered",
             beat, accepted, delivered);
    $finish;
  end

  initial begin
    #350;
    $fatal(1, "FAIL: timeout");
  end
endmodule
