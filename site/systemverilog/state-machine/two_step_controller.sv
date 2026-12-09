module two_step_controller (
  input logic clk, rst, start,
  output logic busy, done
);
  typedef enum logic [1:0] { IDLE, WORK, REPORT } state_t;
  state_t state, next_state;

  always_comb begin
    next_state = state;
    case (state)
      IDLE:   if (start) next_state = WORK;
      WORK:   next_state = REPORT;
      REPORT: next_state = IDLE;
      default: next_state = IDLE;
    endcase
  end

  always_ff @(posedge clk) begin
    if (rst) state <= IDLE;
    else     state <= next_state;
  end

  assign busy = (state == WORK);
  assign done = (state == REPORT);
endmodule

module tb;
  timeunit 1ns;
  timeprecision 1ps;

  logic clk = 0, rst = 1, start = 0;
  logic busy, done;
  two_step_controller dut (.clk(clk), .rst(rst), .start(start),
                           .busy(busy), .done(done));
  always #5 clk = !clk;

  task automatic step(
    input logic reset_value, start_value,
    input logic expected_busy, expected_done
  );
    @(negedge clk);
    rst = reset_value;
    start = start_value;
    @(posedge clk);
    #1;
    $display("rst=%b start=%b | busy=%b done=%b", rst, start, busy, done);
    if ({busy, done} !== {expected_busy, expected_done})
      $fatal(1, "Unexpected outputs after clock edge");
  endtask

  initial begin
    $dumpfile("controller.vcd");
    $dumpvars(0, tb);
    step(1, 0, 0, 0);
    step(0, 1, 1, 0);
    step(0, 0, 0, 1);
    step(0, 0, 0, 0);
    $display("PASS: controller visits IDLE, WORK, REPORT, IDLE");
    $finish;
  end
endmodule
