`timescale 1ns/1ps
module two_step_pipe (
  input  logic       clk, rst,
  input  logic       in_valid,
  input  logic [3:0] in_data,
  output logic       out_valid,
  output logic [3:0] out_data
);
  logic        stage_valid;
  logic [3:0]  stage_data;

  always_ff @(posedge clk) begin
    if (rst) begin
      stage_valid <= 1'b0;
      stage_data  <= 4'd0;
      out_valid   <= 1'b0;
      out_data    <= 4'd0;
    end else begin
      stage_valid <= in_valid;
      out_valid   <= stage_valid;
      if (in_valid)    stage_data <= in_data;
      if (stage_valid) out_data   <= stage_data;
    end
  end
endmodule

module tb;
  logic clk = 1'b0;
  logic rst = 1'b1;
  logic in_valid = 1'b0;
  logic [3:0] in_data = 4'd0;
  logic out_valid;
  logic [3:0] out_data;
  two_step_pipe dut (
    .clk(clk), .rst(rst), .in_valid(in_valid), .in_data(in_data),
    .out_valid(out_valid), .out_data(out_data)
  );
  always #5 clk = ~clk;

  logic        pending_valid = 1'b0;
  logic [3:0]  pending_data = 4'd0;
  int          pending_from = 0;
  int          beat = 0;
  int          matched = 0;

  task automatic run_beat(
    input logic r, valid,
    input logic [3:0] data
  );
    logic expected_valid;
    @(negedge clk);
    rst = r;
    in_valid = valid;
    in_data = data;

    @(posedge clk);
    #1;
    beat++;
    // Compare before saving this beat's input.
    expected_valid = !r && pending_valid;
    if (out_valid !== expected_valid)
      $fatal(1, "FAIL beat=%0d: expected valid=%b, got=%b",
             beat, expected_valid, out_valid);
    if (expected_valid) begin
      if (out_data !== pending_data)
        $fatal(1, "FAIL beat=%0d from beat=%0d: expected data=%0d, got=%0d",
               beat, pending_from, pending_data, out_data);
      matched++;
      $display("beat=%0d: data=%0d (from beat=%0d)",
               beat, out_data, pending_from);
    end else begin
      $display("beat=%0d: no valid output", beat);
    end

    // Reset flushes the slot; otherwise keep this beat's accepted input.
    pending_valid = !r && valid;
    if (pending_valid) begin
      pending_data = data;
      pending_from = beat;
    end
  endtask

  initial begin
    run_beat(1, 0, 4'd0);
    run_beat(0, 1, 4'd2);
    run_beat(0, 1, 4'd9);
    run_beat(0, 0, 4'd0);
    run_beat(0, 1, 4'd15);
    run_beat(1, 1, 4'd4);
    run_beat(0, 1, 4'd5);
    run_beat(0, 0, 4'd0);
    run_beat(0, 0, 4'd0);
    if (pending_valid !== 1'b0)
      $fatal(1, "FAIL: a pending input was not checked");
    $display("PASS: %0d beats, %0d matched outputs", beat, matched);
    $finish;
  end

  initial begin
    #110;
    $fatal(1, "FAIL: timeout");
  end
endmodule
