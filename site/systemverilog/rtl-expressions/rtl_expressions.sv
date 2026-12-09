module tb;
  logic [3:0] a, b;
  logic [3:0] sum4;
  logic [4:0] sum5, from_sum4;
  logic signed [3:0] s;
  logic [3:0] u;
  logic signed [4:0] signed_s, signed_u;
  logic mixed_lt, signed_lt;
  logic [3:0] mask;
  logic any_set;

  initial begin
    a = 4'd13;
    b = 4'd6;
    sum4 = a + b;
    sum5 = {1'b0, a} + {1'b0, b};
    from_sum4 = sum4;
    $display("13+6: narrow=%0d wide=%0d widened_afterward=%0d",
             sum4, sum5, from_sum4);
    if (sum4 !== 4'd3 || sum5 !== 5'd19 || from_sum4 !== 5'd3)
      $fatal(1, "incorrect carry handling");

    s = -4'sd1;
    u = 4'd1;
    signed_s = s;
    signed_u = $signed({1'b0, u});
    mixed_lt = s < u;
    signed_lt = signed_s < signed_u;
    $display("mixed_lt=%b signed_lt=%b", mixed_lt, signed_lt);
    if ({mixed_lt, signed_lt} !== 2'b01)
      $fatal(1, "incorrect signed comparison");

    a = 4'b1010;
    b = 4'b1100;
    mask = a & b;
    any_set = |mask;
    $display("mask=%b any_set=%b", mask, any_set);
    if (mask !== 4'b1000 || any_set !== 1'b1)
      $fatal(1, "incorrect bitwise or reduction result");

    $display("PASS: width, signed comparison and bit operators");
    $finish;
  end
endmodule
