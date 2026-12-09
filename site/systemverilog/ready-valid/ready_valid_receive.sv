`timescale 1ns/1ps
module rv_source (
  input  logic       clk, rst, ready,
  output logic       valid,
  output logic [3:0] data
);
  logic active;
  logic [1:0] index;

  always_comb begin
    valid = active && (index < 2'd3);
    case (index)
      2'd0, 2'd1: data = 4'd7;
      2'd2:       data = 4'd12;
      default:    data = 4'd0;
    endcase
  end

  always_ff @(posedge clk) begin
    if (rst) begin
      active <= 1'b0;
      index  <= 2'd0;
    end else if (!active) begin
      active <= 1'b1;
    end else if (valid && ready) begin
      index <= index + 2'd1;
    end
  end
endmodule

module tb;
  logic clk = 1'b0;
  logic rst = 1'b1;
  logic ready = 1'b0;
  logic valid;
  logic [3:0] data;
  rv_source dut (.clk(clk), .rst(rst), .ready(ready), .valid(valid), .data(data));
  always #5 clk = ~clk;

  logic held = 1'b0;
  logic [3:0] held_data = 4'd0;
  int beat = 0;
  int received = 0;

  task automatic observe(
    input logic r, permit, expected_take,
    input logic [3:0] expected_data
  );
    logic take;
    @(negedge clk);
    rst   = r;
    ready = permit;

    @(posedge clk);
    beat++;
    if (r) begin
      // Reset overrides transfer and cancels the previous stall obligation.
      held = 1'b0;
      #1;
      if (valid !== 1'b0)
        $fatal(1, "FAIL beat=%0d: reset must clear valid, got=%b", beat, valid);
      $display("beat=%0d: reset, no transfer", beat);
    end else begin
      // These are the values presented for this edge, before the DUT updates.
      if (held && (valid !== 1'b1 || data !== held_data))
        $fatal(1, "FAIL beat=%0d: stalled offer changed; expected valid=1 data=%0d, got valid=%b data=%0d",
               beat, held_data, valid, data);
      if (valid !== 1'b0 && valid !== 1'b1)
        $fatal(1, "FAIL beat=%0d: unknown valid", beat);

      take = valid && ready;
      if (take !== expected_take)
        $fatal(1, "FAIL beat=%0d: expected take=%b, got=%b",
               beat, expected_take, take);
      if (take) begin
        if (data !== expected_data)
          $fatal(1, "FAIL beat=%0d: expected data=%0d, got=%0d",
                 beat, expected_data, data);
        received++;
        $display("beat=%0d: receive %0d", beat, data);
      end

      held = valid && !ready;
      if (held) held_data = data;
    end
  endtask

  initial begin
    observe(1, 1, 0, 4'd0);   //  1: reset
    observe(0, 1, 0, 4'd0);   //  2: ready alone
    observe(0, 0, 0, 4'd0);   //  3: first 7 must wait
    observe(0, 0, 0, 4'd0);   //  4: still the same offer
    observe(0, 1, 1, 4'd7);   //  5: accept the first 7
    observe(0, 1, 1, 4'd7);   //  6: accept a second, distinct 7
    observe(0, 0, 0, 4'd0);   //  7: 12 waits
    observe(1, 1, 0, 4'd0);   //  8: reset cancels 12, even with ready
    observe(0, 1, 0, 4'd0);   //  9: restart, no offer at this edge
    observe(0, 1, 1, 4'd7);   // 10: new traversal
    observe(0, 1, 1, 4'd7);   // 11: second 7 of new traversal
    observe(0, 1, 1, 4'd12);  // 12: accept 12
    observe(0, 1, 0, 4'd0);   // 13: nothing left to accept
    $display("PASS: %0d edges checked, %0d transfers", beat, received);
    $finish;
  end

  initial begin
    #150;
    $fatal(1, "FAIL: timeout");
  end
endmodule
