`timescale 1ns/1ps
module three_step_pipe (
  input  logic       clk, rst,
  input  logic       in_valid,
  input  logic [3:0] in_data,
  output logic       out_valid,
  output logic [3:0] out_data
);
  logic v1, v2;
  logic [3:0] d1, d2;

  always_ff @(posedge clk) begin
    if (rst) begin
      v1 <= 1'b0;
      v2 <= 1'b0;
      d1 <= 4'd0;
      d2 <= 4'd0;
      out_valid <= 1'b0;
      out_data  <= 4'd0;
    end else begin
      v1 <= in_valid;
      v2 <= v1;
      out_valid <= v2;
      if (in_valid) d1 <= in_data;
      if (v1)       d2 <= d1;
      if (v2)       out_data <= d2;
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
  three_step_pipe dut (
    .clk(clk), .rst(rst), .in_valid(in_valid), .in_data(in_data),
    .out_valid(out_valid), .out_data(out_data)
  );
  always #5 clk = ~clk;

  typedef struct packed {
    int unsigned from_beat;
    int unsigned due_beat;
    logic [3:0]  expected;
  } ticket_t;

  ticket_t waiting[$];
  localparam int LATENCY = 2;
  int unsigned beat = 0;
  int unsigned matched = 0;
  int unsigned cancelled = 0;
  int peak = 0;

  task automatic run_beat(
    input logic r, offered,
    input logic [3:0] data
  );
    ticket_t head, ticket;

    @(negedge clk);
    rst = r;
    in_valid = offered;
    in_data = data;
    @(posedge clk);
    #1;
    beat++;

    if (r) begin
      if (out_valid !== 1'b0)
        $fatal(1, "FAIL beat=%0d: reset expected valid=0, got=%b",
               beat, out_valid);
      cancelled += waiting.size();
      $display("beat=%0d: reset cancels %0d", beat, waiting.size());
      waiting.delete();
    end else begin
      if (waiting.size() == 0) begin
        if (out_valid !== 1'b0)
          $fatal(1, "FAIL beat=%0d: queue empty; expected valid=0, got=%b",
                 beat, out_valid);
      end else begin
        head = waiting[0];
        if (head.due_beat > beat) begin
          if (out_valid !== 1'b0)
            $fatal(1, "FAIL beat=%0d: not due until beat=%0d; expected valid=0, got=%b",
                   beat, head.due_beat, out_valid);
        end else if (head.due_beat == beat) begin
          if (out_valid !== 1'b1)
            $fatal(1, "FAIL beat=%0d from=%0d: due now; expected valid=1, got=%b",
                   beat, head.from_beat, out_valid);
          if (out_data !== head.expected)
            $fatal(1, "FAIL beat=%0d from=%0d: expected data=%0d, got=%0d",
                   beat, head.from_beat, head.expected, out_data);
          head = waiting.pop_front();
          matched++;
          $display("beat=%0d: data=%0d from=%0d", beat, out_data, head.from_beat);
        end else begin
          $fatal(1, "FAIL beat=%0d: unchecked ticket due at beat=%0d",
                 beat, head.due_beat);
        end
      end

      if (offered) begin
        ticket.from_beat = beat;
        ticket.due_beat  = beat + LATENCY;
        ticket.expected  = data;
        waiting.push_back(ticket);
      end
      if (waiting.size() > peak) peak = waiting.size();
    end
  endtask

  task automatic finish_test;
    ticket_t head;
    if (waiting.size() != 0) begin
      head = waiting[0];
      $fatal(1, "FAIL end: %0d pending; first from=%0d due=%0d",
             waiting.size(), head.from_beat, head.due_beat);
    end
    $display("PASS: %0d beats, %0d matched, %0d cancelled, peak queue=%0d",
             beat, matched, cancelled, peak);
    $finish;
  endtask

  initial begin
    run_beat(1, 0, 4'd0);   // 1: establish reset
    run_beat(0, 1, 4'd2);   // 2: due at beat 4
    run_beat(0, 1, 4'd9);   // 3: due at beat 5; two waiting
    run_beat(0, 1, 4'd15);  // 4: due at beat 6
    run_beat(0, 0, 4'd0);   // 5: no new input; deliver the 9
    run_beat(0, 1, 4'd7);   // 6: due at beat 8 unless reset
    run_beat(0, 1, 4'd3);   // 7: due at beat 9 unless reset
    run_beat(1, 1, 4'd4);   // 8: cancel both; do not accept 4
    run_beat(0, 1, 4'd5);   // 9: due at beat 11
    run_beat(0, 0, 4'd0);   // 10: drain
    run_beat(0, 0, 4'd0);   // 11: deliver the 5
    run_beat(0, 0, 4'd0);   // 12: catch a stray output after drain
    finish_test();
  end

  initial begin
    #140;
    $fatal(1, "FAIL: timeout");
  end
endmodule
