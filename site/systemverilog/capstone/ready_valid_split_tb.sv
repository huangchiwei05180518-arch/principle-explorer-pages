`timescale 1ns/1ps

module ready_valid_split_tb;
  logic clk = 0, rst = 1, in_valid = 0, out_ready = 0;
  logic [3:0] in_data = 0;
  logic in_ready, out_valid;
  logic [3:0] out_data;
  int beat = 0;
  bit bad_driver = $test$plusargs("BAD_DRIVER");
  bit trace_path = $test$plusargs("TRACE_PATH");

  lab_buffer dut (.*);
  always #5 clk = ~clk;

  typedef struct packed {
    logic reset;
    logic in_valid, in_ready;
    logic [3:0] in_data;
    logic out_valid, out_ready;
    logic [3:0] out_data;
  } sample_t;

  logic [3:0] expected [0:1];
  int head = 0, tail = 0;
  int input_errors = 0;
  logic was_waiting = 0;
  logic [3:0] held_data;

  // Driver: change stimulus at the falling edge.
  task automatic drive_before_edge(input logic reset_at_edge, offer,
                                   input logic [3:0] planned_data,
                                   input logic downstream_ready);
    @(negedge clk);
    rst = reset_at_edge;
    in_valid = offer;
    in_data = (bad_driver && planned_data == 4'd9) ? 4'd8 : planned_data;
    out_ready = downstream_ready;
  endtask

  // Scoreboard: use the snapshot to check stability and account for transfers.
  task automatic check_sample(input sample_t observed, input logic [3:0] planned_data);
    if (observed.reset) begin
      head = 0;
      tail = 0;
      was_waiting = 0;
    end else begin
      if (was_waiting && (observed.out_valid !== 1'b1 || observed.out_data !== held_data))
        $fatal(1, "beat %0d: stall expected %0d, got valid=%b data=%0d",
               beat, held_data, observed.out_valid, observed.out_data);

      if (observed.out_valid && observed.out_ready) begin
        if (head == tail)
          $fatal(1, "beat %0d: unexpected output %0d", beat, observed.out_data);
        if (trace_path)
          $display("OUT beat=%0d expected=%0d actual=%0d", beat, expected[head], observed.out_data);
        if (observed.out_data !== expected[head])
          $fatal(1, "beat %0d: expected %0d, got %0d", beat, expected[head], observed.out_data);
        head++;
      end

      if (observed.in_valid && observed.in_ready) begin
        if (tail == $size(expected))
          $fatal(1, "beat %0d: unexpected input %0d", beat, observed.in_data);
        if (trace_path)
          $display("IN  beat=%0d planned=%0d actual=%0d", beat, planned_data, observed.in_data);
        if (observed.in_data !== planned_data) begin
          // Finish this trace so the learner can also see the delivered value.
          $display("beat %0d: driver expected %0d, got %0d", beat, planned_data, observed.in_data);
          input_errors++;
        end
        expected[tail++] = observed.in_data;
      end

      was_waiting = observed.out_valid && !observed.out_ready;
      held_data = observed.out_data;
    end
  endtask

  task automatic trace_sample(input sample_t observed);
    $display("beat=%0d reset=%0b in=%0b/%0b:%0d out=%0b/%0b:%0d",
             beat, observed.reset, observed.in_valid, observed.in_ready, observed.in_data,
             observed.out_valid, observed.out_ready, observed.out_data);
  endtask

`ifdef SPLIT_EXERCISE
  `include "ready_valid_split_exercise.svh"
`else
  `include "ready_valid_split_solution.svh"
`endif

  initial begin
    run_beat(1, 0, 0, 0);
    run_beat(0, 1, 2, 0);
    run_beat(0, 1, 9, 0);
    run_beat(0, 1, 9, 0);
    run_beat(0, 1, 9, 1);
    run_beat(0, 0, 0, 1);
    run_beat(0, 0, 0, 1);

    if (tail != 2 || head != tail)
      $fatal(1, "expected 2 accepted and delivered, got in=%0d out=%0d", tail, head);
    if (input_errors != 0)
      $fatal(1, "%0d input transfer(s) differed from the stimulus plan", input_errors);
    $display("PASS: 2 accepted, 2 delivered, nothing pending");
    $finish;
  end
endmodule
