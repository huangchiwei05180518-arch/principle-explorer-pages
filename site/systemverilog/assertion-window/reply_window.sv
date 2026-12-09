module tb;
  timeunit 1ns;
  timeprecision 1ps;

  bit clk = 0, rst = 1, req = 0, reply = 0;
  int cycle = 0;

  always #5ns clk = ~clk;

  a_reply_window: assert property (
    @(posedge clk) disable iff (rst)
    req |-> ##[1:2] reply
  ) else $fatal(1, "REPLY_WINDOW_FAIL: no reply by %t", $time);

  task automatic step(input bit request_value, reply_value);
    @(negedge clk);
    rst = 0;
    req = request_value;
    reply = reply_value;
    @(posedge clk);
    #1ns;
    cycle++;
    $display("tick=%0d req=%b reply=%b", cycle, req, reply);
  endtask

  initial begin
    step(1, $test$plusargs("EARLY_ONLY"));   // Tick 1
    step($test$plusargs("DOUBLE_REQ"), $test$plusargs("ON_FIRST")); // Tick 2
    step(0, !$test$plusargs("EARLY_ONLY") &&
            !$test$plusargs("NO_REPLY") &&
            !$test$plusargs("ON_FIRST"));   // Tick 3
    step(0, 0);
    $display("PASS: reply window");
    $finish;
  end
endmodule
