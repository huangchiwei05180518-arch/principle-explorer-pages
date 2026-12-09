module tb;
  typedef logic [1:0] code_t;
  typedef enum logic [1:0] {
    HOLD  = 2'b00,
    READ  = 2'b01,
    WRITE = 2'b10
  } command_t;

  command_t command;

  task automatic check_decode(input code_t raw, input command_t expected);
    case (raw)
      2'b00: command = HOLD;
      2'b01: command = READ;
      2'b10: command = WRITE;
      default: command = HOLD;
    endcase
    $display("raw=%b command=%b", raw, command);
    if (command !== expected)
      $fatal(1, "raw=%b expected=%b got=%b", raw, expected, command);
  endtask

  initial begin
`ifdef BYPASS_ENUM
    command = 2'b11; // Intentional compile-time error.
`endif
    check_decode(2'b00, HOLD);
    check_decode(2'b01, READ);
    check_decode(2'b10, WRITE);
    check_decode(2'b11, HOLD);
    check_decode(2'b1x, HOLD);
    $display("PASS: command decode");
    $finish;
  end
endmodule
