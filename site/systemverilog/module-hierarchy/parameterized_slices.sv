module slice_register #(
  parameter int WIDTH = 4
)(
  input logic clk, rst, en,
  input logic [WIDTH-1:0] d,
  output logic [WIDTH-1:0] q
);
  always_ff @(posedge clk) begin
    if (rst)     q <= '0;
    else if (en) q <= d;
  end
endmodule

module registers (
  input logic clk, rst, en,
  input logic [7:0] data,
  output wire [3:0] lo,
  output wire [7:0] full
);
  slice_register #(.WIDTH(4)) low_bits (
    .clk(clk), .rst(rst), .en(en), .d(data[3:0]), .q(lo)
  );
  slice_register #(.WIDTH(8)) all_bits (
    .clk(clk), .rst(rst), .en(en), .d(data), .q(full)
  );
endmodule

module tb;
  timeunit 1ns;
  timeprecision 1ps;
  logic clk = 0, rst = 1, en = 0;
  logic [7:0] data = '0;
  wire [3:0] lo;
  wire [7:0] full;

  registers dut (.clk(clk), .rst(rst), .en(en), .data(data),
                 .lo(lo), .full(full));
  always #5 clk = !clk;

  task automatic check_outputs(input logic [3:0] expected_lo,
                               input logic [7:0] expected_full);
    @(posedge clk);
    #1;
    if (lo !== expected_lo || full !== expected_full)
      $fatal(1, "lo=%h full=%h expected %h %h",
             lo, full, expected_lo, expected_full);
    $display("lo=%h full=%h", lo, full);
  endtask

  initial begin
    check_outputs(4'h0, 8'h00);
    @(negedge clk);
    rst = 0; en = 1; data = 8'hA3;
    check_outputs(4'h3, 8'hA3);
    @(negedge clk);
    en = 0; data = 8'h5C;
    check_outputs(4'h3, 8'hA3);
    $display("PASS: one definition, two instances");
    $finish;
  end
endmodule
