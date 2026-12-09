module tb;
`ifdef NATIVE_COVERGROUP
  covergroup delivery with function sample(bit waited, bit cancelled);
    waited_cp: coverpoint waited {
      bins no_wait = {0};
      bins waited = {1};
    }
    cancelled_cp: coverpoint cancelled {
      bins delivered = {0};
      bins cancelled = {1};
    }
    delivery_cross: cross waited_cp, cancelled_cp;
  endgroup

  delivery observed = new;
`endif

  int hits[2][2];

  task automatic tally(input bit waited, cancelled);
    hits[waited][cancelled]++;
`ifdef NATIVE_COVERGROUP
    observed.sample(waited, cancelled);
`endif
  endtask

  initial begin
    tally(0, 0);
    tally(0, 1);
    tally(1, 0);
    if ($test$plusargs("COMPLETE"))
      tally(1, 1);
    for (int waiting = 0; waiting < 2; waiting++)
      for (int cancel = 0; cancel < 2; cancel++)
        $display("waited=%0d cancelled=%0d hits=%0d",
                 waiting, cancel, hits[waiting][cancel]);
    if (hits[0][0] != 1 || hits[0][1] != 1 || hits[1][0] != 1 ||
        hits[1][1] != ($test$plusargs("COMPLETE") ? 1 : 0))
      $fatal(1, "Unexpected sample counts");
    $finish;
  end
endmodule
