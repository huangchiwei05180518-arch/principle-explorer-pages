module alu8
  import alu8_pkg::*;
(
  input  logic             clk,
  input  logic             rst_n,
  input  alu_instruction_t instruction,
  output alu_result_t      response
);
  wire [2:0] opcode = instruction.opcode;
  wire [7:0] a = instruction.a;
  wire [7:0] b = instruction.b;
  wire [8:0] sum = {1'b0, a} + {1'b0, b};
  wire [8:0] doubled = {a, 1'b0};
  wire a_at_least_b = a >= b;
`ifdef ALU_NARROW_AVERAGE
  // Deliberate fault: discard the carry before dividing by two.
  wire [7:0] average = {1'b0, sum[7:1]};
`else
  wire [7:0] average = sum[8:1];
`endif
  logic [8:0] next_bits;

  always_comb begin
    case (opcode)
      AVG:      next_bits = {1'b0, average};
      DELTA:    next_bits = {1'b0, (a_at_least_b ? a - b : b - a)};
      MIN:      next_bits = {1'b0, (a_at_least_b ? b : a)};
      MAX:      next_bits = {1'b0, (a_at_least_b ? a : b)};
      AT_LEAST: next_bits = {8'b0, a_at_least_b};
      MASK:     next_bits = {1'b0, a & b};
      SAT_ADD:  next_bits = (sum > 9'd255) ? {1'b1, 8'd255} : sum;
      GAIN2:    next_bits = (doubled > 9'd255) ? {1'b1, 8'd255} : doubled;
      default:  next_bits = '0;
    endcase
  end

  always_ff @(posedge clk or negedge rst_n) begin
    if (!rst_n) response <= '0;
    else        response <= next_bits;
  end
endmodule
