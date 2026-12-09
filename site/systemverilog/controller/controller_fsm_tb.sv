module controller_fsm_tb;
  timeunit 1ns;
  timeprecision 1ps;
  import controller_pkg::*;

  logic clk = 0, rst = 1, start = 0;
  logic busy, done;
  controller_rtl dut (.clk(clk), .rst(rst), .start(start), .busy(busy), .done(done));
  always #5 clk = !clk;

  task automatic observe_edge(
    input state_t expected_state,
    input logic [1:0] expected_outputs
  );
    @(posedge clk);
    #1;
    $display("state=%b busy=%b done=%b", dut.state, busy, done);
    if (dut.state !== expected_state || {busy, done} !== expected_outputs)
      $fatal(1, "expected state=%b and outputs=%b", expected_state, expected_outputs);
  endtask

  initial begin
    observe_edge(IDLE, 2'b00);

    @(negedge clk);
    rst = 0;
    start = 1;
    observe_edge(WORK, 2'b10);

    @(negedge clk);
    start = 0;
    observe_edge(REPORT, 2'b01);
    observe_edge(IDLE, 2'b00);

    $display("PASS: IDLE -> WORK -> REPORT -> IDLE");
    $finish;
  end
endmodule
