module tb;
  logic [7:0] word;
  logic [7:0] samples [0:7];
  logic read_bit;

  logic [11:0] word12;
  logic [11:0] readings [0:3];
  logic read_bit12;

  initial begin
    foreach (samples[i]) samples[i] = 8'h00;
    samples[3] = 8'hA6;
    samples[5] = 8'h14;
    word = samples[3];
    read_bit = samples[3][5];

    if (word !== 8'hA6 || read_bit !== 1'b1 ||
        samples[5][3] !== 1'b0)
      $fatal(1, "8-bit sample check failed");

    readings[2] = 12'd2056;
    readings[3] = 12'd2;
    word12 = readings[2];
    read_bit12 = readings[2][3];

    if (word12 !== 12'd2056)
      $fatal(1, "whole word expected 2056, got %0d", word12);
    if (read_bit12 !== 1'b1)
      $fatal(1, "readings[2][3] expected 1, got %b", read_bit12);
    if (readings[3][2] !== 1'b0 || readings[2][11] !== 1'b1)
      $fatal(1, "reverse index or highest bit check failed");

    $display("PASS: 8-bit word=%0d [3][5]=%b [5][3]=%b", word, read_bit, samples[5][3]);
    $display("PASS: 12-bit word=%0d [2][3]=%b [3][2]=%b [2][11]=%b",
             word12, read_bit12, readings[3][2], readings[2][11]);
    $finish;
  end
endmodule
