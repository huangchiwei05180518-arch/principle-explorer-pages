module alu8_tb;
  timeunit 1ns;
  timeprecision 1ps;
  import alu8_pkg::*;

  logic clk = 0;
  logic rst_n = 1;
  alu_instruction_t instruction = '0;
  alu_result_t response;
  logic [8:0] previous = '0;

  alu8 dut (.clk(clk), .rst_n(rst_n), .instruction(instruction), .response(response));
  always #5 clk = ~clk;

  task automatic expect_response(input string label, input logic [8:0] expected);
    if (response !== expected)
      $fatal(1, "FAIL %s at %0t: expected %03h, got %03h",
             label, $time, expected, response);
  endtask

  task automatic check_instruction(
    input string label,
    input alu_opcode_t opcode,
    input logic [7:0] a, b,
    input logic [8:0] expected
  );
    @(negedge clk);
    instruction = {opcode, a, b};
    #1;
    expect_response({"before edge ", label}, previous);
    @(posedge clk);
    #1;
    expect_response({"after edge ", label}, expected);
    $display("PASS %s at %0t: clipped=%b result=%02h",
             label, $time, response.clipped, response.result);
    previous = expected;
  endtask

  initial begin
    $timeformat(-9, 0, " ns", 0);
`ifdef ALU_NARROW_AVERAGE
    $dumpfile("alu8-narrow.vcd");
`else
    $dumpfile("alu8.vcd");
`endif
    $dumpvars(0, alu8_tb);

    #2 rst_n = 0;
    #1 expect_response("reset before first edge", 9'h000);
    #4 rst_n = 1;

    if ($test$plusargs("FORMAT_ONLY")) begin
      instruction = {AVG, 8'd200, 8'd100};
      if ($bits(instruction) != 19 || $bits(response) != 9 ||
          instruction.opcode !== AVG || instruction.a !== 8'd200 || instruction.b !== 8'd100)
        $fatal(1, "FAIL: packed ALU record");
      $display("PASS: instruction=19 bits, response=9 bits, a=200, b=100");
      $finish;
    end

    if ($test$plusargs("AVERAGE_ONLY")) begin
      check_instruction("AVG", AVG, 8'd200, 8'd100, 9'h096);
      check_instruction("AVG rounds down", AVG, 8'd255, 8'd254, 9'h0FE);
      $display("PASS: both AVG vectors and registered output");
      $finish;
    end

    check_instruction("AVG",      AVG,      8'd200, 8'd100, 9'h096);
    check_instruction("DELTA",    DELTA,    8'd30,  8'd90,  9'h03C);
    check_instruction("MIN",      MIN,      8'd72,  8'd21,  9'h015);
    check_instruction("MAX",      MAX,      8'd12,  8'd62,  9'h03E);
    check_instruction("AT_LEAST", AT_LEAST, 8'd100, 8'd100, 9'h001);
    check_instruction("MASK",     MASK,     8'hAA,  8'h0F,  9'h00A);
    check_instruction("SAT_ADD",  SAT_ADD,  8'd250, 8'd10,  9'h1FF);
    check_instruction("GAIN2",    GAIN2,    8'd128, 8'd0,   9'h1FF);

    check_instruction("AVG rounds down",   AVG,      8'd255, 8'd254, 9'h0FE);
    check_instruction("DELTA swapped",     DELTA,    8'd90,  8'd30,  9'h03C);
    check_instruction("MIN a smaller",     MIN,      8'd18,  8'd90,  9'h012);
    check_instruction("MAX a larger",      MAX,      8'd180, 8'd40,  9'h0B4);
    check_instruction("AT_LEAST below",    AT_LEAST, 8'd79,  8'd80,  9'h000);
    check_instruction("MASK alternate",    MASK,     8'hF0,  8'h55,  9'h050);
    check_instruction("SAT_ADD exact 255", SAT_ADD,  8'd250, 8'd5,   9'h0FF);
    check_instruction("GAIN2 fits",        GAIN2,    8'd127, 8'd200, 9'h0FE);

    @(negedge clk);
    #1 expect_response("before reset", 9'h0FE);
    #1 rst_n = 0;
    #1 expect_response("reset between edges", 9'h000);
    @(posedge clk);
    #1 expect_response("reset held across edge", 9'h000);
    #2 rst_n = 1;
    #1 expect_response("release before edge", 9'h000);
    @(posedge clk);
    #1 expect_response("capture after reset release", 9'h0FE);

    $display("PASS: 8 opcodes, 16 vectors, clocked output and asynchronous reset");
    $finish;
  end

  initial begin
    #250;
    $fatal(1, "FAIL: simulation timeout");
  end
endmodule
