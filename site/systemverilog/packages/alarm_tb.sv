module tb;
  timeunit 1ns;
  timeprecision 1ps;
  import alarm_pkg::reading_t;
  reading_t sample;
  wire alarm;

  alarm_check dut (.sample(sample), .alarm(alarm));

  task automatic check_alarm(input logic valid, input logic [7:0] value,
                             input logic expected);
    sample.valid = valid;
    sample.value = value;
    #1;
    $display("valid=%b value=%0d alarm=%b", valid, value, alarm);
    if (alarm !== expected)
      $fatal(1, "expected alarm=%b, got %b", expected, alarm);
  endtask

  initial begin
    check_alarm(1, 8'd59, 0);
    check_alarm(1, 8'd60, 1);
    check_alarm(1, 8'd61, 1);
    check_alarm(0, 8'd61, 0);
    $display("PASS: shared reading type and threshold");
    $finish;
  end
endmodule
