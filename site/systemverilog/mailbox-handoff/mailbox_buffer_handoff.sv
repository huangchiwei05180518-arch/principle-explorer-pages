`timescale 1ns/1ps
module one_slot_buffer (
  input  logic       clk, rst,
  input  logic       in_valid, out_ready,
  input  logic [3:0] in_data,
  output logic       in_ready, out_valid,
  output logic [3:0] out_data
);
  logic full;
  logic [3:0] slot;

  assign in_ready  = !full || out_ready;
  assign out_valid = full;
  assign out_data  = slot;

  always_ff @(posedge clk) begin
    if (rst) begin
      full <= 1'b0;
      slot <= 4'd0;
    end else if (in_valid && in_ready) begin
      full <= 1'b1;
      slot <= in_data;
    end else if (out_valid && out_ready) begin
      full <= 1'b0;
    end
  end
endmodule

class buffer_txn;
  logic [3:0] data;
  int accepted_at;

  function new(input logic [3:0] payload, input int beat_id);
    data = payload;
    accepted_at = beat_id;
  endfunction

  function buffer_txn snapshot();
    buffer_txn saved_copy;
    saved_copy = new(data, accepted_at);
    return saved_copy;
  endfunction
endclass

module tb;
  localparam bit UNSAFE_SHARE = 1'b0;
  logic clk = 1'b0, rst = 1'b1;
  logic in_valid = 1'b0, out_ready = 1'b0;
  logic [3:0] in_data = 4'd0;
  logic in_ready, out_valid;
  logic [3:0] out_data;
  mailbox #(buffer_txn) tx_link;
  bit put2_started, put2_done, end_get_started, end_get_done;
  time put2_at, put2_done_at, end_get_at, end_got_at;
  time get1_at, get2_at, accept1_at, accept2_at;
  int accepted = 0, delivered = 0, second_waits = 0;

  one_slot_buffer dut (
    .clk(clk), .rst(rst), .in_valid(in_valid), .in_data(in_data),
    .in_ready(in_ready), .out_valid(out_valid),
    .out_ready(out_ready), .out_data(out_data)
  );
  always #5 clk = ~clk;

  // The times here arrange the lessons' waits, not a handshake condition.
  initial begin
    #10 rst = 1'b0;
    #50 out_ready = 1'b1;
  end

  task automatic publish(input buffer_txn work);
    buffer_txn msg;
    if (UNSAFE_SHARE)
      msg = work;
    else
      msg = work.snapshot();
    tx_link.put(msg);
  endtask

  task automatic producer;
    buffer_txn scratch;
    #11;
    scratch = new(4'd2, 0);
    publish(scratch);
    $display("%0d ns PUT #1 finished", $time);

    #11;
    scratch.data = 4'd9;
    put2_started = 1;
    put2_at = $time;
    $display("%0d ns PUT #2 started", $time);
    publish(scratch);
    put2_done = 1;
    put2_done_at = $time;
    $display("%0d ns PUT #2 finished", $time);

    #56;
    tx_link.put(null);
  endtask

  task automatic drive(input buffer_txn msg, input bit second);
    @(negedge clk);
    in_data  = msg.data;
    in_valid = 1'b1;
    @(posedge clk);
    while (in_ready !== 1'b1) begin
      if (in_ready !== 1'b0)
        $fatal(1, "FAIL: input ready must not be unknown");
      if (second) second_waits++;
      @(posedge clk);
    end
    accepted++;
    if (second) accept2_at = $time;
    else        accept1_at = $time;
    $display("%0d ns IN data=%0d", $time, in_data);
  endtask

  task automatic driver;
    buffer_txn msg;
    #27;
    tx_link.get(msg);
    get1_at = $time;
    if (msg == null) $fatal(1, "FAIL: first mailbox item was null");
    if (msg.data !== 4'd2)
      $fatal(1, "FAIL %0d ns: first mailbox item expected 2, got %0d", $time, msg.data);
    $display("%0d ns GET #1 data=%0d", $time, msg.data);
    drive(msg, 0);

    #2;
    tx_link.get(msg);
    get2_at = $time;
    if (msg == null) $fatal(1, "FAIL: second mailbox item was null");
    if (msg.data !== 4'd9) $fatal(1, "FAIL: second mailbox item expected 9");
    if (in_ready !== 1'b0)
      $fatal(1, "FAIL: second get must precede hardware readiness");
    $display("%0d ns GET #2 data=%0d while in_ready=0", $time, msg.data);
    drive(msg, 1);

    @(negedge clk);
    in_valid = 1'b0;
    #2;
    end_get_started = 1;
    end_get_at = $time;
    $display("%0d ns GET end started", $time);
    tx_link.get(msg);
    end_get_done = 1;
    end_got_at = $time;
    if (msg != null) $fatal(1, "FAIL: expected end marker, not a third item");
    $display("%0d ns GET end returned null", $time);
  endtask

  // Check actual hardware deliveries, independently of mailbox operations.
  always @(posedge clk) begin
    if (!rst && out_valid && out_ready) begin
      case (delivered)
        0: if (out_data !== 4'd2) $fatal(1, "FAIL: hardware did not deliver 2 first");
        1: if (out_data !== 4'd9) $fatal(1, "FAIL: hardware did not deliver 9 second");
        default: $fatal(1, "FAIL: extra hardware delivery");
      endcase
      delivered++;
      $display("%0d ns OUT data=%0d", $time, out_data);
    end
  end

  initial begin
    // These checks take place strictly inside the two blocked intervals.
    #26;
    if (!put2_started || put2_done)
      $fatal(1, "FAIL: second put should still be blocked at 26 ns");
    #54;
    if (!end_get_started || end_get_done)
      $fatal(1, "FAIL: empty get should still be blocked at 80 ns");
  end

  initial begin
    tx_link = new(1);
    fork
      producer();
      driver();
    join
    if (put2_at != 22 || get1_at != 27 || put2_done_at != get1_at ||
        get2_at != 37 || accept1_at != 35 || accept2_at != 65 ||
        end_get_at != 72 || end_got_at != 83 || second_waits != 2 ||
        accepted != 2 || delivered != 2 || tx_link.num() != 0)
      $fatal(1, "FAIL: mailbox or hardware accounting did not match");
    $display("PASS: two mailbox items, two hardware handshakes, two deliveries");
    $finish;
  end

  initial begin
    #100;
    $fatal(1, "FAIL: timeout");
  end
endmodule
