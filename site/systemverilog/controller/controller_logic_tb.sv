module controller_logic_tb;
  timeunit 1ns;
  timeprecision 1ps;
  import controller_pkg::*;

  state_t state, next_state;
  logic start;
  controller_next_state dut (.state(state), .start(start), .next_state(next_state));

  task automatic check_transition(
    input state_t current,
    input logic request,
    input state_t expected
  );
    state = current;
    start = request;
    #1;
    $display("state=%b start=%b -> next_state=%b", state, start, next_state);
    if (next_state !== expected)
      $fatal(1, "expected next_state=%b, got %b", expected, next_state);
  endtask

  initial begin
    check_transition(IDLE,   1'b0, IDLE);
    check_transition(IDLE,   1'b1, WORK);
    check_transition(WORK,   1'b0, REPORT);
    check_transition(WORK,   1'b1, REPORT);
    check_transition(REPORT, 1'b0, IDLE);
    check_transition(REPORT, 1'b1, IDLE);
    $display("PASS: six controller transitions");
    $finish;
  end
endmodule
