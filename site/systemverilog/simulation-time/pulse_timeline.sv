module tb;
  timeunit 1ns;
`ifdef FINE_PRECISION
  timeprecision 10ps;
`else
  timeprecision 100ps;
`endif
  logic clk = 0;
  logic pulse = 0;

  always #5 clk = ~clk;

  initial begin
    $dumpfile("pulse_timeline.vcd");
    $dumpvars(0, tb);

    #2.36 pulse = 1;
    $display("pulse rises at %.2f ns", $realtime);
    #2.36 pulse = 0;
    $display("pulse falls at %.2f ns", $realtime);

    @(posedge clk);
    $display("clk rises at %.2f ns, pulse=%b", $realtime, pulse);
    @(posedge clk);
    $display("clk rises at %.2f ns, pulse=%b", $realtime, pulse);
    #1ns;
    $finish;
  end
endmodule
