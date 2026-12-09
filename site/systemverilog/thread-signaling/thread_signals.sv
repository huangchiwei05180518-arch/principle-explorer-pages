module tb;
  timeunit 1ns;
  timeprecision 1ps;
  event configured;
  semaphore port_key;
  int inside_port = 0;

  task automatic transfer(input int id);
    if (!$test$plusargs("NO_LOCK")) port_key.get(1);
    inside_port++;
    $display("t=%0.1fns enter=%0d inside=%0d", $realtime, id, inside_port);
    if (inside_port != 1) $fatal(1, "OVERLAP_FAIL: port used by two threads");
    if (id == 1) #4ns;
    else #2ns;
    inside_port--;
    $display("t=%0.1fns leave=%0d", $realtime, id);
    if (!$test$plusargs("NO_LOCK")) port_key.put(1);
  endtask

  initial begin
    #12ns;
    $fatal(1, "TIMEOUT: transfers did not complete");
  end

  initial begin
    port_key = new(1);
    fork
      begin
        #2ns;
        -> configured;
      end
      begin
        @(configured);
        transfer(1);
      end
      begin
        @(configured);
        #1ns;
        transfer(2);
      end
    join
    $display("PASS: both transfers complete");
    $finish;
  end
endmodule
