package controller_pkg;
  typedef enum logic [1:0] {
    IDLE   = 2'b00,
    WORK   = 2'b01,
    REPORT = 2'b10
  } state_t;
endpackage

module controller_next_state (
  input  controller_pkg::state_t state,
  input  logic start,
  output controller_pkg::state_t next_state
);
  import controller_pkg::*;

  always_comb begin
    next_state = state;
    case (state)
      IDLE:   if (start) next_state = WORK;
      WORK:   next_state = REPORT;
      REPORT: next_state = IDLE;
      default: next_state = IDLE;
    endcase
  end
endmodule

module controller_rtl #(
  parameter bit EARLY_BUSY = 1'b0
) (
  input  logic clk, rst, start,
  output logic busy, done
);
  import controller_pkg::*;

  state_t state, next_state;
  controller_next_state transitions (.state(state), .start(start),
                                     .next_state(next_state));

  always_ff @(posedge clk) begin
    if (rst) state <= IDLE;
    else     state <= next_state;
  end

  // EARLY_BUSY is the deliberate fault used in Lab 02.
  assign busy = EARLY_BUSY ? (next_state == WORK) : (state == WORK);
  assign done = (state == REPORT);
endmodule
