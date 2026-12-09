module tb;
  timeunit 1ns;
  timeprecision 1ps;
  int first, second;

  function automatic int local_count();
    int count = 0;
    count++;
    return count;
  endfunction

  function static int shared_count();
    static int count = 0;
    count++;
    return count;
  endfunction

`ifdef STATIC_CAPTURE
  task static capture(input int tag, output int result);
`else
  task automatic capture(input int tag, output int result);
`endif
    int saved;
    saved = tag;
    #4ns;
    result = saved;
  endtask

  initial begin
    first = local_count();
    second = local_count();
    $display("automatic count: %0d, %0d", first, second);
    if (first != 1 || second != 1) $fatal(1, "expected a new count each call");

    first = shared_count();
    second = shared_count();
    $display("static count: %0d, %0d", first, second);
    if (first != 1 || second != 2) $fatal(1, "expected count to be retained");

    fork
      capture(12, first);
      begin
        #1ns;
        capture(29, second);
      end
    join
    $display("overlapping calls: first=%0d second=%0d", first, second);
    if (first != 12 || second != 29) $fatal(1, "expected distinct captures");
    $display("PASS: storage lifetime");
    $finish;
  end
endmodule
