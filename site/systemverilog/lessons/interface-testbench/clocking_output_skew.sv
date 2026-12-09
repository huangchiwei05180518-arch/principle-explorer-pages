interface skew_bus(input bit clk);
  timeunit 1ns;
  timeprecision 1ps;

  bit req_zero, req_later;

  clocking drive_cb @(posedge clk);
    output #0 req_zero;
    output #2ns req_later;
  endclocking
endinterface

module tb;
  timeunit 1ps;
  timeprecision 1ps;

  bit clk;
  skew_bus bus(clk);

  always #5ns clk = ~clk;

  initial begin
    @(bus.drive_cb);
    bus.drive_cb.req_zero <= 1'b1;
    bus.drive_cb.req_later <= 1'b1;
  end

  // Model the DUT's rising-edge reads. Integer $time checks use picoseconds.
  always @(posedge clk) begin
    $display("sample t=%0t: zero=%0b later=%0b", $time, bus.req_zero, bus.req_later);
    if ($time == 5000 && (bus.req_zero || bus.req_later))
      $fatal(1, "The first edge must read the old values");
    if ($time == 15000 && !(bus.req_zero && bus.req_later))
      $fatal(1, "The next edge must read both new values");
  end

  always @(posedge bus.req_zero) begin
    if ($time != 5000) $fatal(1, "Incorrect zero-skew drive time");
    $display("drive t=%0t: req_zero=1", $time);
  end

  always @(posedge bus.req_later) begin
    if ($time != 7000) $fatal(1, "Incorrect delayed drive time");
    $display("drive t=%0t: req_later=1", $time);
  end

  initial begin
    $timeformat(-9, 0, " ns", 0);
    #16ns;
    $display("PASS clocking output skew");
    $finish;
  end
endmodule
