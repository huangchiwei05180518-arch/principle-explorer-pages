module tb;
  timeunit 1ns;
  timeprecision 1ps;

  bit sent = 0;
  bit observed = 0;

  initial begin
    fork
      begin
        #2;
        sent = 1;
        $display("%0d ns: sender finished", int'($realtime));
      end
      begin
        wait (sent);
        #3;
        observed = 1;
        $display("%0d ns: observer finished", int'($realtime));
      end
    join_any

    $display("%0d ns: parent resumed, observed=%b", int'($realtime), observed);
    if (!sent || observed)
      $fatal(1, "Expected only the sender to have finished");
    wait (observed);
    $display("PASS: both processes finished at %0d ns", int'($realtime));
    $finish;
  end

  initial begin
    #10;
    $fatal(1, "Timeout waiting for the observer");
  end
endmodule
