module tb;
  typedef struct packed {
`ifdef SWAP_FIELDS
    logic [2:0] channel;
    logic       valid;
`else
    logic       valid;
    logic [2:0] channel;
`endif
    logic [7:0] sample;
  } reading_t;

  typedef union packed {
    reading_t    fields;
    logic [11:0] bits;
  } reading_view_t;

  reading_view_t reading;

  initial begin
    reading.fields.valid   = 1'b1;
    reading.fields.channel = 3'd3;
    reading.fields.sample  = 8'hA6;
    $display("before=%03h", reading.bits);
    if ($bits(reading) != 12 || reading.bits !== 12'hBA6)
      $fatal(1, "expected a 12-bit reading equal to BA6");
    reading.bits[7:0] = 8'h3C;
    $display("after=%03h valid=%0d channel=%0d sample=%0h",
             reading.bits, reading.fields.valid, reading.fields.channel,
             reading.fields.sample);
    if (reading.bits !== 12'hB3C || reading.fields.sample !== 8'h3C)
      $fatal(1, "expected both views to show the updated sample");
    $display("PASS: packed reading layout");
    $finish;
  end
endmodule
