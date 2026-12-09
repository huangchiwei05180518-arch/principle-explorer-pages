module two_registers (
  input  logic       clk, rst,
  input  logic [3:0] data,
  output logic [3:0] first, second
);
`ifdef BLOCKING_WRITES
  // Deliberate fault used by the Lab.
  always @(posedge clk) begin
    if (rst) begin
      first = 0;
      second = 0;
    end else begin
      first = data;
      second = first;
    end
  end
`else
  always_ff @(posedge clk) begin
    if (rst) begin
      first <= 0;
      second <= 0;
    end else begin
      first <= data;
      second <= first;
    end
  end
`endif
endmodule

module tb;
  timeunit 1ns;
  timeprecision 1ps;
  logic clk = 0;
  logic rst = 1;
  logic [3:0] data = 0;
  wire [3:0] first, second;

  two_registers dut (.clk(clk), .rst(rst), .data(data),
                     .first(first), .second(second));
  always #5 clk = !clk;

  task automatic check_registers(input logic [3:0] expected_first, expected_second);
    @(posedge clk);
    #1;
    $display("data=%0d first=%0d second=%0d", data, first, second);
    if ({first, second} !== {expected_first, expected_second})
      $fatal(1, "expected first=%0d second=%0d, got %0d %0d",
             expected_first, expected_second, first, second);
  endtask

  initial begin
    check_registers(4'd0, 4'd0);
    @(negedge clk);
    rst = 0;
    data = 4'd3;
    check_registers(4'd3, 4'd0);
    @(negedge clk);
    data = 4'd10;
    check_registers(4'd10, 4'd3);
    $display("PASS: second register samples the previous first register value");
    $finish;
  end
endmodule
