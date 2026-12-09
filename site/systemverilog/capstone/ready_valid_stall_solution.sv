`timescale 1ns/1ps

module lab_buffer (
  input  logic clk, rst, in_valid, out_ready,
  input  logic [3:0] in_data,
  output logic in_ready, out_valid,
  output logic [3:0] out_data
);
  logic full;
  logic [3:0] slot;
  int fault_mode = 0;

  initial begin
    if ($value$plusargs("FAULT=%d", fault_mode) &&
        (fault_mode < 0 || fault_mode > 3))
      $fatal(1, "FAULT must be 0, 1, 2, or 3");
  end

  assign in_ready = !full || out_ready;
  assign out_valid = full;
  assign out_data = slot;

  always @(posedge clk) begin
    if (rst) begin
      full <= 1'b0;
      slot <= 4'd0;
    end else if (in_valid && (in_ready || fault_mode == 1)) begin
      full <= 1'b1;
      slot <= (fault_mode == 3 && in_data == 4'd9) ? 4'd8 : in_data;
    end else if (out_valid && out_ready) begin
      full <= (fault_mode == 2);
    end
  end
endmodule

module lab_tb;
  logic clk = 0, rst = 1, in_valid = 0, out_ready = 0;
  logic [3:0] in_data = 0;
  logic in_ready, out_valid;
  logic [3:0] out_data;
  int beat = 0;

  lab_buffer dut (.*);
  always #5 clk = ~clk;

  logic [3:0] expected [0:1];
  int head = 0, tail = 0;
  logic was_waiting = 0;
  logic [3:0] held_data;

  task automatic check_edge;
    if (rst) begin
      head = 0;
      tail = 0;
      was_waiting = 0;
    end else begin
      if (was_waiting && (out_valid !== 1'b1 || out_data !== held_data))
        $fatal(1, "beat %0d: stall expected %0d, got valid=%b data=%0d",
               beat, held_data, out_valid, out_data);

      if (out_valid && out_ready) begin
        if (head == tail)
          $fatal(1, "beat %0d: unexpected output %0d", beat, out_data);
        if (out_data !== expected[head])
          $fatal(1, "beat %0d: expected %0d, got %0d",
                 beat, expected[head], out_data);
        head++;
      end
      if (in_valid && in_ready) begin
        if (tail == $size(expected))
          $fatal(1, "beat %0d: unexpected input %0d", beat, in_data);
        expected[tail++] = in_data;
      end

      was_waiting = out_valid && !out_ready;
      held_data = out_data;
    end
  endtask

  task automatic drive(input logic reset_at_edge, offer,
                       input logic [3:0] data,
                       input logic downstream_ready);
    @(negedge clk);
    rst = reset_at_edge;
    in_valid = offer;
    in_data = data;
    out_ready = downstream_ready;
    @(posedge clk);
    beat++;
    $display("beat=%0d reset=%0b in=%0b/%0b:%0d out=%0b/%0b:%0d",
             beat, rst, in_valid, in_ready, in_data,
             out_valid, out_ready, out_data);
    check_edge();
  endtask

  initial begin
    drive(1, 0, 0, 0);
    drive(0, 1, 2, 0);
    drive(0, 1, 9, 0);
    drive(0, 1, 9, 0);
    drive(0, 1, 9, 1);
    drive(0, 0, 0, 1);
    drive(0, 0, 0, 1);

    if (tail != 2 || head != tail)
      $fatal(1, "expected 2 accepted and delivered, got in=%0d out=%0d", tail, head);
    $display("PASS: 2 accepted, 2 delivered, nothing pending");
    $finish;
  end
endmodule
