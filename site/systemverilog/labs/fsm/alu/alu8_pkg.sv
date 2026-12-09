package alu8_pkg;
  typedef enum logic [2:0] {
    AVG      = 3'd0,
    DELTA    = 3'd1,
    MIN      = 3'd2,
    MAX      = 3'd3,
    AT_LEAST = 3'd4,
    MASK     = 3'd5,
    SAT_ADD  = 3'd6,
    GAIN2    = 3'd7
  } alu_opcode_t;

  typedef struct packed {
    alu_opcode_t opcode;
    logic [7:0]  a;
    logic [7:0]  b;
  } alu_instruction_t;

  typedef struct packed {
    logic       clipped;
    logic [7:0] result;
  } alu_result_t;
endpackage
