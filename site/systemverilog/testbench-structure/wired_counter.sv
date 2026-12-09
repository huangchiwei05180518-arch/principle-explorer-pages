module counter (
  input  logic       clk, rst, en,
  output logic [1:0] count
);
  timeunit 1ns;
  timeprecision 1ps;

  always_ff @(posedge clk) begin
    if (rst) count <= 0;
`ifdef IGNORE_EN
    else count <= count + 2'd1;
`else
    else if (en) count <= count + 2'd1;
`endif
  end
endmodule

program counter_test (
  input  logic       clk,
  output logic       rst, en,
  input  logic [1:0] count
);
  timeunit 1ns;
  timeprecision 1ps;

  task automatic step(input logic reset_value, enable_value,
                      input logic [1:0] expected);
    @(negedge clk);
    rst = reset_value;
    en  = enable_value;
    @(posedge clk);
    #1ns;
    $display("rst=%b en=%b count=%d", rst, en, count);
    if (count !== expected)
      $fatal(1, "WIRING_TEST_FAIL: expected %d, got %d", expected, count);
  endtask

  initial begin
    rst = 1;
    en = 0;
    step(1, 0, 2'd0);
    step(0, 1, 2'd1);
    step(0, 0, 2'd1);
    step(0, 1, 2'd2);
    $display("PASS: reset, increment and hold");
    $finish;
  end
endprogram

module tb;
  timeunit 1ns;
  timeprecision 1ps;
  logic clk = 0, rst, en;
  logic [1:0] count;

  always #5ns clk = ~clk;

  counter dut (.clk(clk), .rst(rst), .en(en), .count(count));
  counter_test test_plan (.clk(clk), .rst(rst), .en(en), .count(count));
endmodule
