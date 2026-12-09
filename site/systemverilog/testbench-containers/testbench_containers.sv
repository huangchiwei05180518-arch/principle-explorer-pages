module tb;
  int samples[];
  int pending[$];
  int by_id[int];
  int next_value;

  initial begin
    samples = new[2];
    samples[0] = 2;
    samples[1] = 9;

    pending.push_back(samples[0]);
    pending.push_back(samples[1]);
    next_value = pending.pop_front();

    by_id[17] = samples[0];
    by_id[42] = samples[1];

    $display("samples=%0d first=%0d pending=%0d",
             samples.size(), next_value, pending.size());
    $display("id42=%0d has_id3=%0d", by_id[42], by_id.exists(3));
    if (samples.size() != 2 || next_value != 2 || pending.size() != 1 ||
        pending[0] != 9 || !by_id.exists(42) || by_id[42] != 9 ||
        by_id.exists(3))
      $fatal(1, "Unexpected container result");
    $display("PASS: dynamic array, queue and associative array");
    $finish;
  end
endmodule
