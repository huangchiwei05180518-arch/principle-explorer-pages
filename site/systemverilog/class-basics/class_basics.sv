module tb;
  class transaction;
    int data;

    function new(int initial_data);
      data = initial_data;
    endfunction

    virtual function int score();
      return data;
    endfunction
  endclass

  class doubled_transaction extends transaction;
    function new(int initial_data);
      super.new(initial_data);
    endfunction

    virtual function int score();
      return data * 2;
    endfunction
  endclass

  transaction original, alias_handle, snapshot, base_view;
  doubled_transaction doubled;

  initial begin
    original = new(2);
    alias_handle = original;
    snapshot = new(original.data);
    original.data = 9;

    doubled = new(4);
    base_view = doubled;
    $display("alias=%0d snapshot=%0d inherited score=%0d",
             alias_handle.data, snapshot.data, base_view.score());
    if (alias_handle.data != 9 || snapshot.data != 2 || base_view.score() != 8)
      $fatal(1, "Unexpected object or method result");
    $display("PASS: handles, independent objects and virtual dispatch");
    $finish;
  end
endmodule
