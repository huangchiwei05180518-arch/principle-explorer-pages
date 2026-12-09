module tb;
  timeunit 1ns;
  timeprecision 1ps;
  bit clk = 0, request = 0, reply = 0;
  always #5 clk = !clk;

  sequence reply_high;
    reply;
  endsequence

  property reply_on_next_edge;
    @(posedge clk) request |=> reply_high;
  endproperty

  next_edge: assert property (reply_on_next_edge)
    else $fatal(1, "SVA_FAIL at %0t", $time);

  initial begin
    int index_value;
    index_value = 3;
    assert (index_value >= 0 && index_value < 4)
      else $fatal(1, "Index outside the four slots");

    @(negedge clk);
    request = 1;
    @(negedge clk);
    request = 0;
    reply = !$test$plusargs("NO_REPLY");
    @(negedge clk);
    reply = 0;
    $display("PASS: observed request and next-edge reply");
    $finish;
  end
endmodule
