module controller (
  input  logic       clk, rst, start,
  output logic       busy, done,
  output logic [2:0] state_bits
);
`ifdef ONE_HOT
  typedef enum logic [2:0] {
    IDLE = 3'b001,
`ifdef BAD_WORK_CODE
    WORK = 3'b011,
`else
    WORK = 3'b010,
`endif
    REPORT = 3'b100
  } state_t;
`else
  typedef enum logic [1:0] {
    IDLE = 2'b00, WORK = 2'b01, REPORT = 2'b10
  } state_t;
`endif

  state_t state, next_state;

  always_comb begin
    next_state = IDLE;
    case (state)
      IDLE:   if (start) next_state = WORK;
      WORK:   next_state = REPORT;
      REPORT: next_state = IDLE;
      default: next_state = IDLE;
    endcase
  end

  always_ff @(posedge clk) begin
    if (rst) state <= IDLE;
    else     state <= next_state;
  end

  assign busy = (state == WORK);
  assign done = (state == REPORT);
  assign state_bits = state;
endmodule

module tb;
  timeunit 1ns;
  timeprecision 1ps;
  logic clk = 0, rst = 1, start = 0;
  wire busy, done;
  wire [2:0] state_bits;
  controller dut (.clk(clk), .rst(rst), .start(start),
                  .busy(busy), .done(done), .state_bits(state_bits));
  always #5ns clk = ~clk;

  task automatic check(input logic [1:0] expected_io,
                       input logic [2:0] binary_code, one_hot_code);
    @(posedge clk);
    #1ns;
    $display("state=%b busy=%b done=%b", state_bits, busy, done);
    if ({busy, done} !== expected_io)
      $fatal(1, "expected busy/done=%b, got %b", expected_io, {busy, done});
`ifdef ONE_HOT
    if ($isunknown(state_bits) || !$onehot(state_bits))
      $fatal(1, "state must have one known high bit, got %b", state_bits);
    if (state_bits !== one_hot_code)
      $fatal(1, "expected one-hot code %b, got %b", one_hot_code, state_bits);
`else
    if (state_bits !== binary_code)
      $fatal(1, "expected binary code %b, got %b", binary_code, state_bits);
`endif
  endtask

  initial begin
    check(2'b00, 3'b000, 3'b001);
    @(negedge clk);
    rst = 0;
    start = 1;
    check(2'b10, 3'b001, 3'b010);
    @(negedge clk);
    start = 0;
    check(2'b01, 3'b010, 3'b100);
    check(2'b00, 3'b000, 3'b001);
    $display("PASS: state encoding and visible behavior");
    $finish;
  end
endmodule
