module measurement_tb;
  timeunit 1ns;
  timeprecision 1ps;

  logic clk = 1'b0;
  logic rst_n = 1'b0;
  logic start_a = 1'b0, ready_a = 1'b0;
  logic start_b = 1'b0;
  logic capture_a, valid_a, capture_b, valid_b;
  int deliveries_a = 0, deliveries_b = 0;
  int waits_a = 0;

  measurement_ctrl #(
`ifdef MEASURE_BAD_ENCODING
    .BAD_ENCODING(1'b1),
`endif
`ifdef MEASURE_DROP_ON_STALL
    .DROP_ON_STALL(1'b1)
`else
    .DROP_ON_STALL(1'b0)
`endif
  ) probe_a (.clk(clk), .rst_n(rst_n), .start(start_a), .result_ready(ready_a),
             .sample_en(capture_a), .result_valid(valid_a));
  measurement_ctrl probe_b (.clk(clk), .rst_n(rst_n), .start(start_b), .result_ready(1'b1),
                            .sample_en(capture_b), .result_valid(valid_b));

  always #5 clk = ~clk;

  always @(posedge clk) begin
    if (rst_n) begin
      if (valid_a && ready_a) deliveries_a++;
      if (valid_b) deliveries_b++;
      if (valid_a && !ready_a) waits_a++;
      $display("%3t A=%b/%b/%b B=%b/%b", $time, capture_a, valid_a, ready_a, capture_b, valid_b);
    end
  end

  initial begin
    string trace_name;
    $timeformat(-9, 0, " ns", 0);
    if (!$value$plusargs("TRACE=%s", trace_name))
      trace_name = "measurement.vcd";
    $dumpfile(trace_name);
    $dumpvars(0, measurement_tb);

    @(negedge clk);
    rst_n = 1;
    start_a = 1;
    @(negedge clk);
    start_a = 0;
    repeat (2) @(negedge clk);
    start_b = 1;
    @(negedge clk);
    start_b = 0;
    ready_a = 1;
    repeat (3) @(negedge clk);
    if (deliveries_a != 1 || deliveries_b != 1 || waits_a != 2)
      $fatal(1, "EXPECTED_TRANSFERS: A=%0d B=%0d A_waits=%0d", deliveries_a, deliveries_b, waits_a);

    $display("PASS: A delivered once after two waits; B delivered once");
    $finish;
  end
endmodule
