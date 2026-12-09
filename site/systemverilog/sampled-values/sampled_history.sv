module tb;
  timeunit 1ns;
  timeprecision 1ps;

  bit clk = 0, rst = 1, history_valid = 0;
  bit [1:0] bus = 0;
  logic [1:0] q;

  always #5ns clk = ~clk;

  always_ff @(posedge clk) begin
    if (rst) begin
      history_valid <= 0;
      q <= 0;
    end else begin
      history_valid <= 1;
      q <= $test$plusargs("BAD_Q") ? 2'b00 : bus;
    end
  end

  a_previous_input: assert property (
    @(posedge clk) disable iff (rst)
    history_valid |-> q == $past(bus)
  ) else $fatal(1, "HISTORY_FAIL: q sampled as %b", $sampled(q));

  // The stimulus below lets each property isolate one distinction.
  a_change_without_rise: assert property (
    @(posedge clk) disable iff (rst)
    history_valid && bus == 2'b10 |->
      $changed(bus) && !$rose(bus)
  );
  a_low_bit_rise: assert property (
    @(posedge clk) disable iff (rst)
    history_valid && bus == 2'b11 |-> $rose(bus)
  );
  a_high_bit_fall: assert property (
    @(posedge clk) disable iff (rst)
    history_valid && $past(bus) == 2'b11 && bus == 2'b01 |->
      $fell(bus[1]) && !$fell(bus)
  );
  a_stays_stable: assert property (
    @(posedge clk) disable iff (rst)
    history_valid && bus == 2'b01 && $past(bus) == 2'b01 |->
      $stable(bus)
  );

  task automatic send(input bit [1:0] value);
    @(negedge clk);
    rst = 0;
    bus = value;
    @(posedge clk);
    #1ns;
    $display("bus=%b q_after_edge=%b", bus, q);
  endtask

  initial begin
    send(2'b00);
    send(2'b10);
    send(2'b11);
    send(2'b01);
    send(2'b01);
    $display("PASS: register history and sampled values");
    $finish;
  end
endmodule
