`timescale 1ns/1ps
// `define COMPARE_CLOCKING_SAMPLES

module load_reg (
  input  logic       clk, rst, en,
  input  logic [3:0] d,
  output logic [3:0] q
);
  always_ff @(posedge clk) begin
    if      (rst) q <= 4'h0;
    else if (en)  q <= d;
  end
endmodule

module tb;
  logic clk = 1'b0;
  logic rst = 1'b0;
  logic en  = 1'b0;
  logic [3:0] d = 4'h0;
  logic [3:0] q;

  logic [3:0] on_edge, after_zero;
`ifdef COMPARE_CLOCKING_SAMPLES
  logic [3:0] before_edge, after_nba;
`endif
  localparam logic [3:0] EXPECT_BEFORE = 4'd10;
  localparam logic [3:0] EXPECT_AFTER  = 4'd0;

  load_reg dut (.clk(clk), .rst(rst), .en(en), .d(d), .q(q));
  always #5 clk = ~clk;

`ifdef COMPARE_CLOCKING_SAMPLES
  clocking before_cb @(posedge clk);
    input #1step q;
  endclocking
  clocking after_cb @(posedge clk);
    input #0 q;
  endclocking

  // Wait on each block's own event before reading its sample.
  initial begin
    repeat (5) @(before_cb);
    before_edge = before_cb.q;
  end
  initial begin
    repeat (5) @(after_cb);
    after_nba = after_cb.q;
  end
`endif

  task automatic drive(
    input logic r, e,
    input logic [3:0] data
  );
    @(negedge clk);
    rst = r;
    en  = e;
    d   = data;
  endtask

  initial begin
    drive(1, 0, 4'd0);   // 10 ns: reset at 15 ns
    drive(0, 1, 4'd10);  // 20 ns: store 10 at 25 ns
    drive(0, 0, 4'd3);   // 30 ns: hold 10 at 35 ns
    drive(1, 1, 4'd15);  // 40 ns: reset wins at 45 ns

    @(posedge clk);
    on_edge = q;
    #0;                  // Procedural delay, not a clocking input skew
    after_zero = q;
    $display("%0d ns: on_edge=%0d after_zero=%0d",
             $time, on_edge, after_zero);

    #1;
    $display("%0d ns: live_q=%0d", $time, q);
    if (on_edge !== EXPECT_BEFORE || after_zero !== EXPECT_BEFORE)
      $fatal(1, "FAIL raw reads: expected %0d, got %0d and %0d",
             EXPECT_BEFORE, on_edge, after_zero);
    if (q !== EXPECT_AFTER)
      $fatal(1, "FAIL live_q: expected %0d, got %0d", EXPECT_AFTER, q);

`ifdef COMPARE_CLOCKING_SAMPLES
    $display("45 ns samples: before_cb=%0d after_cb=%0d",
             before_edge, after_nba);
    if (before_edge !== EXPECT_BEFORE)
      $fatal(1, "FAIL before_cb: expected %0d, got %0d",
             EXPECT_BEFORE, before_edge);
    if (after_nba !== EXPECT_AFTER)
      $fatal(1, "FAIL after_cb: expected %0d, got %0d",
             EXPECT_AFTER, after_nba);
    $display("PASS: procedural reads and clocking samples");
`else
    $display("PASS: procedural reads");
`endif
    $finish;
  end

  initial begin
    #60;
    $fatal(1, "FAIL: timeout");
  end
endmodule
