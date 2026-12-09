module controller_directed_tb #(
  parameter bit EARLY_BUSY = 1'b0
);
  timeunit 1ns;
  timeprecision 1ps;

  logic clk = 0, rst = 1, start = 0;
  logic busy, done;
  controller_rtl #(.EARLY_BUSY(EARLY_BUSY)) dut (
    .clk(clk), .rst(rst), .start(start), .busy(busy), .done(done)
  );
  always #5 clk = !clk;

  task automatic require_outputs(input string phase, input logic [1:0] expected);
    $display("%s: busy=%b done=%b", phase, busy, done);
    if ({busy, done} !== expected)
      $fatal(1, "%s: expected %b, got %b", phase, expected, {busy, done});
  endtask

  task automatic check_after_edge(input string phase, input logic [1:0] expected);
    @(posedge clk);
    #1;
    require_outputs(phase, expected);
  endtask

  initial begin
    if (EARLY_BUSY) $dumpfile("controller-early-busy.vcd");
    else            $dumpfile("controller-normal.vcd");
    $dumpvars(0, controller_directed_tb);

    check_after_edge("after reset", 2'b00);

    @(negedge clk);
    rst = 0;
    start = 1;
    #1;
    require_outputs("before start edge", 2'b00);
    check_after_edge("after start edge", 2'b10);

    @(negedge clk);
    start = 0;
    check_after_edge("after work edge", 2'b01);
    check_after_edge("after report edge", 2'b00);

    $display("PASS: five directed checks");
    $finish;
  end
endmodule
