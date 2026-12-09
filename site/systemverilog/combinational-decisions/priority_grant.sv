module priority_grant (
  input  logic req_a, req_b,
  output logic [1:0] grant
);
  localparam logic [1:0] NONE = 2'b00, A = 2'b01, B = 2'b10;

  always_comb begin
`ifndef MISSING_DEFAULT
    grant = NONE;
`endif
    if (req_a)      grant = A;
    else if (req_b) grant = B;
  end
endmodule

module tb;
  timeunit 1ns;
  timeprecision 1ps;
  logic req_a, req_b;
  wire [1:0] grant;

  priority_grant dut (.req_a(req_a), .req_b(req_b), .grant(grant));

  task automatic check_grant(input logic a, b,
                             input logic [1:0] expected);
    req_a = a;
    req_b = b;
    #1;
    $display("req=%b%b grant=%b", a, b, grant);
    if (grant !== expected)
      $fatal(1, "req=%b%b expected=%b got=%b", a, b, expected, grant);
  endtask

  initial begin
    check_grant(1, 0, 2'b01);
    check_grant(0, 0, 2'b00);
    check_grant(0, 1, 2'b10);
    check_grant(1, 1, 2'b01);
    $display("PASS: all four request combinations");
    $finish;
  end
endmodule
