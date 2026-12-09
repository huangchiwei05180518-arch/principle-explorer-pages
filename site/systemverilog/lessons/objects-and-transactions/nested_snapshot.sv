class receipt_info;
  int accepted_at;

  function new(int accepted_at);
    this.accepted_at = accepted_at;
  endfunction
endclass

class annotated_txn;
  int data;
  receipt_info info;

  function new(int data, receipt_info info = null);
    this.data = data;
    this.info = info;
  endfunction

  function annotated_txn snapshot();
    annotated_txn saved;
    saved = new(data);
    if (info != null)
      saved.info = new(info.accepted_at);
    return saved;
  endfunction
endclass

module tb;
  receipt_info info;
  annotated_txn source, shared, shallow, deep, no_info, no_info_copy;

  initial begin
    info = new(2);
    source = new(2, info);
    shared = source;
    shallow = new source;
    deep = source.snapshot();

    source.info.accepted_at = 5;
    source.data = 9;
    if (shared.info.accepted_at != 5 || shared.data != 9 ||
        shallow.info.accepted_at != 5 || shallow.data != 2 ||
        deep.info.accepted_at != 2 || deep.data != 2)
      $fatal(1, "Unexpected snapshot result");
    $display("accepted_at: shared=%0d shallow=%0d deep=%0d",
             shared.info.accepted_at, shallow.info.accepted_at, deep.info.accepted_at);
    $display("data: shared=%0d shallow=%0d deep=%0d",
             shared.data, shallow.data, deep.data);

    no_info = new(2);
    no_info_copy = no_info.snapshot();
    if (no_info_copy.info != null || no_info_copy.data != 2)
      $fatal(1, "Snapshot did not preserve absent receipt");
    $display("PASS nested snapshot; null remains null");
    $finish;
  end
endmodule
