module alu8
  import alu8_pkg::*;
(
  input  logic             clk,
  input  logic             rst_n,
  input  alu_instruction_t instruction,
  output alu_result_t      response
);
  wire [7:0] a = instruction.a;
  wire [7:0] b = instruction.b;
  wire [2:0] opcode = instruction.opcode;
  wire [8:0] sum = '0; // Lesson 02 TODO: preserve the carry from a + b.
  wire [7:0] average = sum[8:1];
  logic [8:0] next_bits;

  always_comb begin
    case (opcode)
      AVG:     next_bits = {1'b0, average};
      // Lesson 05 TODO: implement DELTA, MIN, MAX, AT_LEAST, MASK, SAT_ADD and GAIN2.
      default: next_bits = '0;
    endcase
  end

  always_ff @(posedge clk or negedge rst_n) begin
    if (!rst_n) response <= '0;
    else        response <= next_bits;
  end
endmodule
