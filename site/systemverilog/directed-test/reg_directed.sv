`timescale 1ns/1ps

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
  int checked = 0;

  load_reg dut (.clk(clk), .rst(rst), .en(en), .d(d), .q(q));
  always #5 clk = ~clk;

  task automatic run_case(
    input string name,
    input logic r, e,
    input logic [3:0] data, expected
  );
    @(negedge clk);
    rst = r;
    en  = e;
    d   = data;

    @(posedge clk);
    #1;
    if (q !== expected) begin
      $fatal(1, "FAIL %s @ %0t: rst=%b en=%b d=%h expected=%h got=%h",
             name, $time, rst, en, d, expected, q);
    end
    checked++;
  endtask

  initial begin
    run_case("reset",          1'b1, 1'b0, 4'h0, 4'h0);
    run_case("load-a",         1'b0, 1'b1, 4'hA, 4'hA);
    run_case("hold-with-d=3",  1'b0, 1'b0, 4'h3, 4'hA);
    run_case("reset-over-en",  1'b1, 1'b1, 4'hF, 4'h0);
    run_case("load-after-rst", 1'b0, 1'b1, 4'h5, 4'h5);
    $display("PASS: %0d directed checks", checked);
    $finish;
  end

  initial begin
    #100;
    $fatal(1, "FAIL timeout after %0d checks", checked);
  end
endmodule

