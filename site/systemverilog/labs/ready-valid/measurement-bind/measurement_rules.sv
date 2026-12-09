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

  a_wait_holds_valid: assert property (
    @(posedge clk) disable iff (!rst_n)
      (result_valid && !result_ready) |=> result_valid
  ) else $fatal(1, "WAIT_HOLDS_VALID %m at %0t: sampled valid=%b",
                $time, $sampled(result_valid));
endmodule

bind measurement_ctrl measurement_rules rules (
  .clk(clk), .rst_n(rst_n), .phase(phase),
  .result_valid(result_valid), .result_ready(result_ready)
);
