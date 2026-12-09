class trial;
  rand  bit [1:0] lane;
  randc bit [1:0] slot;
  constraint weights {
`ifdef RANGE_TOTAL
    lane dist {0 := 9, 1 := 1, 2 := 1, 3 := 1};
`else
    lane dist {0 := 3, 1 := 1, 2 := 1, 3 := 1};
`endif
  }
endclass

module tb;
  initial begin
    trial draw;
    int hit[4];
    bit [3:0] seen;
    int unsigned seed;
    draw = new;
    seed = 7142;
    if ($value$plusargs("SEED=%d", seed)) $display("seed=%0d", seed);
    draw.srandom(seed);
    repeat (4) begin
      seen = 0;
      repeat (4) begin
        if (draw.randomize() == 0) $fatal(1, "randomize() failed");
        if (seen[draw.slot]) $fatal(1, "slot repeated in one cycle");
        seen[draw.slot] = 1;
        $write("%0d ", draw.slot);
      end
      $display("");
      if (seen != 4'b1111) $fatal(1, "cycle did not cover all four slots");
    end
    repeat (6000) begin
      if (draw.randomize() == 0) $fatal(1, "randomize() failed");
      hit[draw.lane]++;
    end
    foreach (hit[i]) $display("lane %0d: %0d", i, hit[i]);
    foreach (hit[i]) if (hit[i] == 0) $fatal(1, "a legal lane did not appear in this run");
    $display("PASS: full cyclic blocks; observed frequencies printed above");
    $finish;
  end
endmodule
