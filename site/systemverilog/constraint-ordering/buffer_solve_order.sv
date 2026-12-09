class buffer_plan;
  rand bit [3:0] payload;
  rand bit [1:0] stall_cycles;

  constraint legal {
    payload >= 4'd1;
    payload <= 4'd12;
    stall_cycles <= 2'd2;
    if (stall_cycles != 2'd0)
      payload >= 4'd8;
  }

  constraint wait_first {
    solve stall_cycles before payload;
  }
endclass

module tb;
  localparam int DRAWS = 2200;
  localparam int SEED = 42;

  function automatic bit allowed(input int d, input int w);
    case (w)
      0: return d >= 1 && d <= 12;
      1, 2: return d >= 8 && d <= 12;
      default: return 0;
    endcase
  endfunction

  task automatic count_legal_pairs;
    int row_count [0:3];
    for (int w = 0; w < 4; w++) begin
      row_count[w] = 0;
      for (int d = 0; d < 16; d++)
        if (allowed(d, w)) row_count[w]++;
    end
    if (row_count[0] != 12 || row_count[1] != 5 ||
        row_count[2] != 5 || row_count[3] != 0)
      $fatal(1, "FAIL: reference model has wrong legal pair counts");
    $display("THEORY: legal pairs per wait 0/1/2 = %0d/%0d/%0d",
             row_count[0], row_count[1], row_count[2]);
  endtask

  task automatic probe_pairs(input buffer_plan plan, input string label_text);
    bit ok;
    ok = plan.randomize() with {
      payload == 4'd8;
      stall_cycles == 2'd2;
    };
    if (!ok) $fatal(1, "FAIL %s: (8,2) should solve", label_text);
    if (plan.payload != 4'd8 || plan.stall_cycles != 2'd2)
      $fatal(1, "FAIL %s: solved pair differs from request", label_text);

    ok = plan.randomize() with {
      payload == 4'd7;
      stall_cycles == 2'd2;
    };
    if (ok) $fatal(1, "FAIL %s: (7,2) should be rejected", label_text);
    $display("CHECK %s: (8,2) solved; (7,2) rejected", label_text);
  endtask

  task automatic count_draws(input buffer_plan plan, input string label_text);
    int hit_wait [0:2];
    int hit_pair, d, w;
    foreach (hit_wait[i]) hit_wait[i] = 0;
    hit_pair = 0;
    repeat (DRAWS) begin
      if (!plan.randomize())
        $fatal(1, "FAIL %s: base constraints did not solve", label_text);
      d = plan.payload;
      w = plan.stall_cycles;
      if (!allowed(d, w))
        $fatal(1, "FAIL %s: illegal pair (%0d,%0d)", label_text, d, w);
      hit_wait[w]++;
      if (d == 8 && w == 2) hit_pair++;
    end
    $display("SAMPLE %s: draws=%0d wait0=%0d wait1=%0d wait2=%0d pair8_2=%0d",
             label_text, DRAWS, hit_wait[0], hit_wait[1], hit_wait[2], hit_pair);
  endtask

  initial begin
    buffer_plan without_order, with_order;
    without_order = new();
    with_order = new();
    without_order.wait_first.constraint_mode(0);
    with_order.wait_first.constraint_mode(1);
    if (without_order.wait_first.constraint_mode() != 0 ||
        with_order.wait_first.constraint_mode() != 1)
      $fatal(1, "FAIL: ordering constraint mode was not set");

    count_legal_pairs();
    probe_pairs(without_order, "unordered");
    probe_pairs(with_order, "wait-first");
    without_order.srandom(SEED);
    with_order.srandom(SEED);
    count_draws(without_order, "unordered");
    count_draws(with_order, "wait-first");
    $display("PASS: sampled pairs legal; both directed boundary checks passed");
    $finish;
  end
endmodule
