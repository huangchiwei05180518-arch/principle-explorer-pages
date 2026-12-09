module tb;
  logic [3:0] nibble = 4'b1110;
  logic signed [3:0] signed_nibble = 4'b1110;
  logic signed [7:0] extended_signed;
  logic [7:0] extended_unsigned;
  logic [3:0] truncated;
  logic [3:0] sample;

  initial begin
    extended_unsigned = nibble;
    extended_signed = signed_nibble;
    truncated = 8'h3e;
    sample = 4'b10x1;

    $display("unsigned=%0d bits=%b", extended_unsigned, extended_unsigned);
    $display("signed=%0d bits=%b", extended_signed, extended_signed);
    $display("truncated=%h", truncated);
    $display("== %b  === %b  unknown=%b",
             sample == 4'b1001, sample === 4'b1001, $isunknown(sample));

    if (extended_unsigned !== 8'h0e || extended_signed !== 8'hfe ||
        truncated !== 4'he || (sample == 4'b1001) !== 1'bx ||
        (sample === 4'b1001) !== 1'b0 || !$isunknown(sample))
      $fatal(1, "Unexpected width or four-state result");
    $display("PASS: width and four-state checks");
    $finish;
  end
endmodule
