  task automatic sample_edge(output sample_t observed);
    @(posedge clk);
    observed.reset = rst;
    observed.in_valid = in_valid;
    observed.in_ready = in_ready;
    observed.in_data = in_data;
    observed.out_valid = out_valid;
    observed.out_ready = out_ready;
    observed.out_data = out_data;
  endtask

  task automatic run_beat(input logic reset_at_edge, offer,
                          input logic [3:0] planned_data,
                          input logic downstream_ready);
    sample_t observed;
    drive_before_edge(reset_at_edge, offer, planned_data, downstream_ready);
    sample_edge(observed);
    beat++;
    trace_sample(observed);
    check_sample(observed, planned_data);
  endtask
