module register4(input logic clk, rst, input logic [3:0] d,
                 output logic [3:0] q);
  always_ff @(posedge clk) begin
    if (rst) q <= 4'd0;
    else     q <= d;
  end
endmodule

module tb;
  timeunit 1ns;
  timeprecision 1ps;
  logic clk = 0, rst = 1;
  logic [3:0] d = 4'd3;
  wire [3:0] q;
  register4 dut(.clk(clk), .rst(rst), .d(d), .q(q));

  always #5ns clk = ~clk;

  initial begin
    $dumpfile("first_register.vcd");
    $dumpvars(0, tb);
    @(posedge clk);
    #1ns;
    if (q !== 4'd0) $fatal(1, "reset did not clear q");
    @(negedge clk);
    rst = 0;
    d = 4'd9;
    #1ns;
    if (q !== 4'd0) $fatal(1, "q changed before the sampling edge");
    @(posedge clk);
    #1ns;
    if (q !== 4'd9) $fatal(1, "q did not capture 9");
    $display("PASS: input changed at 10 ns; register updated at 15 ns");
    $finish;
  end
endmodule
