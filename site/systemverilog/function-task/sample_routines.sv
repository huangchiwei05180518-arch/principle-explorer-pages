module tb;
  logic [7:0] case_input   [0:2];
  logic [3:0] expected_hi  [0:2];

  function automatic logic [3:0] upper_four(input logic [7:0] sample);
    return sample[7:4];
  endfunction

  task automatic check_sample(input logic [7:0] sample,
                              input logic [3:0] expected);
    logic [3:0] got;
    got = upper_four(sample);
    if (got !== expected)
      $fatal(1, "sample=%0d expected=%0d got=%0d", sample, expected, got);
  endtask

  initial begin
    case_input[0] = 8'd166; expected_hi[0] = 4'd10;
    case_input[1] = 8'd20;  expected_hi[1] = 4'd1;
    case_input[2] = 8'd240; expected_hi[2] = 4'd15;

    foreach (case_input[i]) begin
      check_sample(case_input[i], expected_hi[i]);
    end

    $display("PASS: %0d sample checks", $size(case_input));
    $finish;
  end
endmodule
