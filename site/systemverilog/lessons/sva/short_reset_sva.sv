module tb;
  timeunit 1ns;
  timeprecision 1ps;
  bit clk, rst, out_valid, out_ready;
  logic [3:0] out_data;
  int reset_edges;
  always #5 clk = ~clk;
  always @(posedge clk) if (rst) reset_edges++;
  hold_waiting: assert property (
    @(posedge clk) disable iff (rst)
    (out_valid && !out_ready) |=> (out_valid && $stable(out_data))
  ) else $fatal(1,"HOLD_FAIL time=%0t",$time);
  initial begin
    #20; out_valid=1; out_data=2;
    #7; if ($test$plusargs("SHORT") || $test$plusargs("EDGE")) rst=1;
    #3; if (!$test$plusargs("EDGE")) rst=0;
    #1; out_data=9;
    #3; $display("BEFORE_CHECK resets=%0d rst=%0d",reset_edges,rst);
    #2; $display("COMPLETE resets=%0d",reset_edges);
    $finish;
  end
endmodule

