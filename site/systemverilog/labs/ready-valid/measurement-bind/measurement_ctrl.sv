module measurement_ctrl #(
  parameter bit BAD_ENCODING = 1'b0,
  parameter bit DROP_ON_STALL = 1'b0
) (
  input  logic clk, rst_n, start, result_ready,
  output logic sample_en, result_valid
);
  timeunit 1ns;
  timeprecision 1ps;

  localparam logic [2:0] IDLE    = 3'b001;
  localparam logic [2:0] CAPTURE = 3'b010;
  localparam logic [2:0] REPORT  = 3'b100;
  logic [2:0] phase;

  assign sample_en    = phase[1];
  assign result_valid = phase[2];

  always_ff @(posedge clk) begin
    if (!rst_n) begin
      phase <= IDLE;
    end else begin
      case (phase)
        IDLE:    if (start) phase <= BAD_ENCODING ? 3'b011 : CAPTURE;
        CAPTURE: phase <= REPORT;
        REPORT:  if (result_ready || DROP_ON_STALL) phase <= IDLE;
        default: phase <= IDLE;
      endcase
    end
  end
endmodule
