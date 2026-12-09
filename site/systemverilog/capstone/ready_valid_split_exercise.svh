  task automatic sample_edge(output sample_t observed);
    @(posedge clk);
    // TODO: Replace this guard with assignments for the seven sampled signals.
    $fatal(1, "sample_edge TODO: capture reset and both sides of the handshake");
  endtask

  task automatic run_beat(input logic reset_at_edge, offer,
                          input logic [3:0] planned_data,
                          input logic downstream_ready);
    sample_t observed;
    drive_before_edge(reset_at_edge, offer, planned_data, downstream_ready);
    // TODO: Take a snapshot, advance the beat, then report and check the snapshot.
    $fatal(1, "run_beat TODO: connect the monitor and scoreboard");
  endtask
