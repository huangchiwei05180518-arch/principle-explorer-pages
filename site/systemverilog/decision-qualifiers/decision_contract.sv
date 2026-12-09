module tb;
  timeunit 1ns;
  timeprecision 1ps;
  bit [1:0] grant;

  task automatic decide_unique(input bit [1:0] req);
    grant = 0;
    unique case (1'b1)
      req[1]: grant = 2'b01;
      req[0]: grant = 2'b10;
    endcase
  endtask

  task automatic decide_priority(input bit [1:0] req);
    grant = 0;
    priority case (1'b1)
      req[1]: grant = 2'b01;
      req[0]: grant = 2'b10;
    endcase
  endtask

  task automatic decide_optional(input bit [1:0] req);
    grant = 0;
    unique0 case (1'b1)
      req[1]: grant = 2'b01;
      req[0]: grant = 2'b10;
    endcase
  endtask

  initial begin
    if ($test$plusargs("UNIQUE_NONE")) decide_unique(2'b00);
    else if ($test$plusargs("UNIQUE_BOTH")) decide_unique(2'b11);
    else if ($test$plusargs("PRIORITY_NONE")) decide_priority(2'b00);
    else if ($test$plusargs("OPTIONAL_BOTH")) decide_optional(2'b11);
    else begin
      decide_unique(2'b01);
      if (grant != 2'b10) $fatal(1, "unique: expected B (10)");
      decide_priority(2'b11);
      if (grant != 2'b01) $fatal(1, "priority: expected A (01)");
      decide_optional(2'b00);
      if (grant != 0) $fatal(1, "unique0: expected no grant");
    end
    $display("PASS: permitted branch matches");
    $finish;
  end
endmodule
