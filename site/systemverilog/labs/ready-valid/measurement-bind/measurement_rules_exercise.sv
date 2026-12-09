module measurement_rules (
  input logic       clk, rst_n,
  input logic [2:0] phase,
  input logic       result_valid, result_ready
);
  timeunit 1ns;
  timeprecision 1ps;

  a_phase_onehot: assert property (
    @(posedge clk) disable iff (!rst_n) $onehot(phase)
  ) else $fatal(1, "PHASE_ONEHOT %m at %0t: sampled phase=%b", $time, $sampled(phase));

  // TODO: After one sample with valid=1 and ready=0, require valid on the next sample.
endmodule

bind measurement_ctrl measurement_rules rules (
  .clk(clk), .rst_n(rst_n), .phase('0), // TODO: Wire to the controller state.
  .result_valid(result_valid), .result_ready(result_ready)
);
