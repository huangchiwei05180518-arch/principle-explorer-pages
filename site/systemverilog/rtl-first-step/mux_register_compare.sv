`timescale 1ns/1ps

module mux_register_v (
  input wire clk, sel,
  input wire [3:0] a, b,
  output reg [3:0] picked, q
);
  always @* begin
    if (sel) picked = b;
    else     picked = a;
  end

  always @(posedge clk)
    q <= picked;
endmodule

module mux_register_sv (
  input wire clk, sel,
  input wire [3:0] a, b,
  output logic [3:0] picked, q
);
  always_comb begin
    if (sel) picked = b;
    else     picked = a;
  end

  always_ff @(posedge clk)
    q <= picked;
endmodule

module tb;
  logic clk, sel;
  logic [3:0] a, b;
  wire [3:0] pick_v, q_v, pick_sv, q_sv;

  mux_register_v  old_dut(clk, sel, a, b, pick_v,  q_v);
  mux_register_sv new_dut(clk, sel, a, b, pick_sv, q_sv);

  initial begin
    clk = 0; sel = 1; a = 4'h3; b = 4'hA;
    #1;
    if (pick_v !== 4'hA || pick_sv !== 4'hA)
      $fatal(1, "sel=1: picked expected a, old=%h new=%h", pick_v, pick_sv);

    clk = 1;
    #1;
    if (q_v !== 4'hA || q_sv !== 4'hA)
      $fatal(1, "first edge: q expected a, old=%h new=%h", q_v, q_sv);

    clk = 0; sel = 0;
    #1;
    if (pick_v !== 4'h3 || pick_sv !== 4'h3)
      $fatal(1, "sel=0 before edge: picked expected 3, old=%h new=%h", pick_v, pick_sv);
    if (q_v !== 4'hA || q_sv !== 4'hA)
      $fatal(1, "before edge: q expected a, old=%h new=%h", q_v, q_sv);

    a = 4'h5;
    #1;
    if (pick_v !== 4'h5 || pick_sv !== 4'h5 ||
        q_v !== 4'hA || q_sv !== 4'hA)
      $fatal(1, "input change before edge should affect picked but not q");

    clk = 1;
    #1;
    if (q_v !== 4'h5 || q_sv !== 4'h5)
      $fatal(1, "second edge: q expected 5, old=%h new=%h", q_v, q_sv);

    $display("PASS: MUX + register matched expected behavior");
    $finish;
  end
endmodule
