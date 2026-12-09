`timescale 1ns/1ps

typedef struct packed {
  logic reset, in_valid, in_ready, out_valid, out_ready;
  logic [3:0] in_data, out_data;
} buffer_edge_sample_t;

interface buffer_project_link(input logic clk);
  logic rst = 1'b1;
  logic in_valid = 1'b0, out_ready = 1'b0;
  logic [3:0] in_data = '0;
  buffer_edge_sample_t sampled;

  modport drive_view (input clk, output rst, in_valid, in_data, out_ready);
  modport watch_view (input clk, sampled);
endinterface

package buffer_project_pkg;
  typedef struct packed {
    bit stop;
    bit reset, offer, permit;
    logic [3:0] data;
  } command_t;

  class buffer_txn;
    logic [3:0] data;
    int accepted_at;

    function new(logic [3:0] data = '0, int accepted_at = 0);
      this.data = data;
      this.accepted_at = accepted_at;
    endfunction

    function buffer_txn snapshot();
      buffer_txn saved = new(data, accepted_at);
      return saved;
    endfunction
  endclass

  class buffer_plan;
    rand bit [3:0] payload;
    rand bit [1:0] stall_cycles;

    constraint legal {
      payload inside {[4'd1:4'd12]};
      stall_cycles <= 2;
      if (stall_cycles != 0)
        payload >= 8;
    }
  endclass

  class edge_record;
    int beat;
    command_t planned;
    buffer_edge_sample_t pins;
    buffer_txn accepted_word;
  endclass

  class buffer_driver;
    virtual buffer_project_link.drive_view vif;
    mailbox #(command_t) requests, drive_plan;
    bit driver_fault, trace_mailbox;

    function new(virtual buffer_project_link.drive_view vif,
                 mailbox #(command_t) requests, mailbox #(command_t) drive_plan,
                 bit driver_fault, bit trace_mailbox);
      this.vif = vif;
      this.requests = requests;
      this.drive_plan = drive_plan;
      this.driver_fault = driver_fault;
      this.trace_mailbox = trace_mailbox;
    endfunction

    task run();
      command_t step;
      int beat = 0;
      forever begin
        requests.get(step);
        @(negedge vif.clk);
        if (step.stop) begin
          drive_plan.put(step);
          return;
        end
        beat++;
        vif.rst = step.reset;
        vif.in_valid = step.offer;
        vif.out_ready = step.permit;
        // Alter the whole held offer, so the first discrepancy is an accepted value.
        vif.in_data = driver_fault && (beat inside {[3:5]}) ? 4'd8 : step.data;
        drive_plan.put(step);
        if (trace_mailbox && beat == 5)
          $display("MAILBOX driver: beat=5 placed offer %0d before the edge", vif.in_data);
      end
    endtask
  endclass

  class buffer_monitor;
    virtual buffer_project_link.watch_view vif;
    mailbox #(command_t) drive_plan;
    mailbox #(edge_record) observed;
    bit alias_fault, trace_mailbox;

    function new(virtual buffer_project_link.watch_view vif,
                 mailbox #(command_t) drive_plan, mailbox #(edge_record) observed,
                 bit alias_fault, bit trace_mailbox);
      this.vif = vif;
      this.drive_plan = drive_plan;
      this.observed = observed;
      this.alias_fault = alias_fault;
      this.trace_mailbox = trace_mailbox;
    endfunction

    task run();
      buffer_txn scratch = new();
      command_t step;
      edge_record record;
      int beat = 0;
      forever begin
        drive_plan.get(step);
        if (step.stop) begin
          observed.put(null);
          return;
        end
        @(posedge vif.clk);
        // Read the immutable edge sample after the sampling process has run.
        #1;
        beat++;
        record = new();
        record.beat = beat;
        record.planned = step;
        record.pins = vif.sampled;
        if (!record.pins.reset && record.pins.in_valid && record.pins.in_ready) begin
          scratch.data = record.pins.in_data;
          scratch.accepted_at = beat;
          record.accepted_word = alias_fault ? scratch : scratch.snapshot();
        end
        if (trace_mailbox && beat == 5)
          $display("MAILBOX monitor: beat=5 sampled OUT %0d and IN %0d",
                   record.pins.out_data, record.pins.in_data);
        observed.put(record);
      end
    endtask
  endclass

  class buffer_scoreboard;
    mailbox #(edge_record) observed;
    buffer_txn waiting[$];
    int accepted, delivered, cancelled, beats;
    int wait_one, wait_many, swaps, wait_cancel;
    int stall_span;
    bit held_in, held_out;
    logic [3:0] held_in_data, held_out_data;

    function new(mailbox #(edge_record) observed);
      this.observed = observed;
    endfunction

    function void check_edge(edge_record record);
      buffer_edge_sample_t e = record.pins;
      bit occupied = waiting.size() != 0;
      bit take_in, take_out;
      buffer_txn old_word;

      beats = record.beat;
      if (e.reset !== record.planned.reset || e.in_valid !== record.planned.offer ||
          e.out_ready !== record.planned.permit)
        $fatal(1, "DRIVER FAIL beat=%0d: command controls differ from plan", beats);
      if (e.reset) begin
        if (occupied && stall_span > 0) wait_cancel++;
        $display("beat=%0d: reset drops %0d", beats, waiting.size());
        cancelled += waiting.size();
        waiting.delete();
        stall_span = 0;
        held_in = 0;
        held_out = 0;
        return;
      end

      if (e.out_valid !== occupied || e.in_ready !== (!occupied || e.out_ready))
        $fatal(1, "DUT FAIL beat=%0d: handshake controls disagree with pending data", beats);
      if (held_in && (e.in_valid !== 1'b1 || e.in_data !== held_in_data))
        $fatal(1, "DRIVER FAIL beat=%0d: a pending offer changed", beats);
      if (held_out && (e.out_valid !== 1'b1 || e.out_data !== held_out_data))
        $fatal(1, "DUT FAIL beat=%0d: a stalled output changed", beats);

      take_in = e.in_valid && e.in_ready;
      take_out = e.out_valid && e.out_ready;
      // Compare old output before pushing the actual new acceptance.
      if (take_out) begin
        old_word = waiting.pop_front();
        if (e.out_data !== old_word.data)
          $fatal(1, "OUTPUT CHECK FAIL beat=%0d: expected output=%0d (accepted at beat %0d), got=%0d",
                 beats, old_word.data, old_word.accepted_at, e.out_data);
        delivered++;
        $display("beat=%0d: OUT %0d", beats, e.out_data);
        if (stall_span == 1) wait_one++;
        if (stall_span >= 2) wait_many++;
        if (take_in) swaps++;
        stall_span = 0;
      end else if (e.out_valid && !e.out_ready) begin
        stall_span++;
      end
      if (take_in) begin
        if (e.in_data !== record.planned.data)
          $fatal(1, "DRIVER FAIL beat=%0d: planned input=%0d, actual=%0d",
                 beats, record.planned.data, e.in_data);
        waiting.push_back(record.accepted_word);
        accepted++;
        $display("beat=%0d: IN %0d", beats, e.in_data);
      end
      held_in = e.in_valid && !e.in_ready;
      held_out = e.out_valid && !e.out_ready;
      held_in_data = e.in_data;
      held_out_data = e.out_data;
    endfunction

    task run();
      edge_record record;
      forever begin
        observed.get(record);
        if (record == null) return;
        check_edge(record);
      end
    endtask
  endclass
endpackage

module project_tb;
  import buffer_project_pkg::*;
  localparam int RANDOM_COUNT = 4;
  logic clk = 1'b0;
  logic in_ready, out_valid;
  logic [3:0] dut_data, observed_out_data;
  int driven_edges = 0;
  bit output_fault;
  bit trace_mailbox;
  buffer_project_link bus(clk);
  mailbox #(command_t) requests, drive_plan;
  mailbox #(edge_record) observed;
  buffer_driver driver;
  buffer_monitor monitor;
  buffer_scoreboard scoreboard;

  one_slot_buffer dut (
    .clk(bus.clk), .rst(bus.rst), .in_valid(bus.in_valid),
    .out_ready(bus.out_ready), .in_data(bus.in_data), .in_ready(in_ready),
    .out_valid(out_valid), .out_data(dut_data)
  );
  assign observed_out_data = output_fault && driven_edges == 6 ? 4'd8 : dut_data;

  always #5 clk = ~clk;
  // The first falling edge prepares beat 1, sampled at 15 ns.
  always @(negedge clk) driven_edges <= driven_edges + 1;

  always @(posedge clk) begin
    bus.sampled = '{bus.rst, bus.in_valid, in_ready, out_valid,
                    bus.out_ready, bus.in_data, observed_out_data};
    if (bus.rst) begin
      #1;
      if (out_valid !== 1'b0)
        $fatal(1, "DUT FAIL beat=%0d: reset must clear out_valid", driven_edges);
    end
  end

  a_hold_output: assert property (
    @(posedge clk) disable iff (bus.rst)
    (out_valid && !bus.out_ready) |=> (out_valid && $stable(observed_out_data))
  ) else $fatal(1, "SVA FAIL: stalled output changed at %0t", $time);

  task automatic send_step(bit reset, bit offer, logic [3:0] data, bit permit);
    command_t step = '{stop: 0, reset: reset, offer: offer, permit: permit, data: data};
    requests.put(step);
  endtask

  task automatic queue_reference_trace();
    // Lessons 09–11. Retain this order as the directed regression prefix.
    send_step(1, 0, 4'd0,  1);
    send_step(0, 1, 4'd2,  0);
    send_step(0, 1, 4'd9,  0);
    send_step(0, 1, 4'd9,  0);
    send_step(0, 1, 4'd9,  1);
    send_step(0, 0, 4'd0,  1);
    send_step(0, 1, 4'd12, 0);
    send_step(1, 1, 4'd4,  1);
    send_step(0, 1, 4'd5,  1);
    send_step(0, 0, 4'd0,  0);
    send_step(0, 1, 4'd0,  1);
    send_step(0, 0, 4'd0,  1);
    send_step(0, 0, 4'd0,  1);
    send_step(0, 1, 4'd6,  0);
    send_step(0, 0, 4'd0,  0);
    send_step(1, 0, 4'd0,  1);
    send_step(0, 0, 4'd0,  1);
  endtask

  task automatic queue_random_word(int item, int payload, int wait_cycles);
    if (payload < 1 || payload > 12 || wait_cycles < 0 || wait_cycles > 2 ||
        (wait_cycles != 0 && payload < 8))
      $fatal(1, "PLAN FAIL item=%0d: illegal data=%0d wait=%0d", item, payload, wait_cycles);
    $display("PLAN_ITEM %0d data=%0d wait=%0d", item, payload, wait_cycles);
    send_step(0, 1, 4'(payload), 0);
    repeat (wait_cycles) send_step(0, 0, 4'd0, 0);
    send_step(0, 0, 4'd0, 1);
  endtask

  task automatic queue_random_plan(int seed, string save_file);
    buffer_plan plan = new();
    int fd = 0;
    int solved;
    plan.srandom(seed);
    $display("SEED %0d", seed);
    if (save_file != "") begin
      fd = $fopen(save_file, "w");
      if (fd == 0) $fatal(1, "PLAN FAIL: cannot write %s", save_file);
      $fdisplay(fd, "RVPLAN1 %0d", seed);
    end
    for (int i = 1; i <= RANDOM_COUNT; i++) begin
      if (i == 1)
        solved = plan.randomize() with { payload == 4'd10; stall_cycles == 2'd2; };
      else
        solved = plan.randomize();
      if (solved == 0)
        $fatal(1, "PLAN FAIL item=%0d: base constraints did not solve", i);
      if (fd != 0) $fdisplay(fd, "%0d %0d", plan.payload, plan.stall_cycles);
      queue_random_word(i, int'(plan.payload), int'(plan.stall_cycles));
      if (i == 1) begin
        solved = plan.randomize() with { payload == 4'd3; stall_cycles == 2'd2; };
        if (solved != 0)
          $fatal(1, "PLAN FAIL: contradictory request unexpectedly solved");
        $display("REJECT: data=3 wait=2; request was not queued");
      end
    end
    if (fd != 0) $fclose(fd);
  endtask

  task automatic queue_replay(string filename);
    int fd = $fopen(filename, "r");
    int seed, payload, wait_cycles;
    string marker, extra;
    if (fd == 0) $fatal(1, "PLAN FAIL: cannot read %s", filename);
    if ($fscanf(fd, "%s %d", marker, seed) != 2 || marker != "RVPLAN1")
      $fatal(1, "PLAN FAIL: invalid replay header");
    $display("REPLAY seed=%0d", seed);
    for (int i = 1; i <= RANDOM_COUNT; i++) begin
      if ($fscanf(fd, "%d %d", payload, wait_cycles) != 2)
        $fatal(1, "PLAN FAIL item=%0d: missing replay entry", i);
      queue_random_word(i, payload, wait_cycles);
    end
    if ($fscanf(fd, "%s", extra) == 1)
      $fatal(1, "PLAN FAIL: unexpected entry after the fourth request");
    $fclose(fd);
  endtask

  task automatic generate_commands(bit random_traffic, string replay_file,
                                   int seed, string save_file);
    command_t end_of_plan = '{stop: 1, default: '0};
    queue_reference_trace();
    if (replay_file != "") queue_replay(replay_file);
    else if (random_traffic) queue_random_plan(seed, save_file);
    // Verify that the queue and DUT have drained before sending the stop marker.
    if (random_traffic || replay_file != "") send_step(0, 0, 4'd0, 1);
    requests.put(end_of_plan);
    if (trace_mailbox)
      $display("MAILBOX generator: queued the stimulus and a stop marker");
  endtask

  initial begin
    int seed = 42;
    string save_file = "", replay_file = "";
    bit random_traffic = $test$plusargs("RANDOM_TRAFFIC");
    int expected_extra;

    void'($value$plusargs("SEED=%d", seed));
    void'($value$plusargs("SAVE_PLAN=%s", save_file));
    void'($value$plusargs("REPLAY_PLAN=%s", replay_file));
    if ((random_traffic && replay_file != "") || (save_file != "" && !random_traffic))
      $fatal(1, "Choose generation with +RANDOM_TRAFFIC or replay with +REPLAY_PLAN=<file>");

    output_fault = $test$plusargs("OUTPUT_FAULT");
    trace_mailbox = $test$plusargs("TRACE_MAILBOX");
    requests = new();
    drive_plan = new();
    observed = new();
    driver = new(bus, requests, drive_plan, $test$plusargs("DRIVER_FAULT"), trace_mailbox);
    monitor = new(bus, drive_plan, observed, $test$plusargs("ALIAS_FAULT"), trace_mailbox);
    scoreboard = new(observed);

    fork
      generate_commands(random_traffic, replay_file, seed, save_file);
      driver.run();
      monitor.run();
      scoreboard.run();
    join

    expected_extra = (random_traffic || replay_file != "") ? RANDOM_COUNT : 0;
    if (scoreboard.waiting.size() != 0 || scoreboard.accepted != 6 + expected_extra ||
        scoreboard.delivered != 4 + expected_extra || scoreboard.cancelled != 2)
      $fatal(1, "FAIL: transfer accounting after drain");
    if (scoreboard.wait_one == 0 || scoreboard.wait_many == 0 ||
        scoreboard.swaps == 0 || scoreboard.wait_cancel != 1)
      $fatal(1, "FAIL: directed coverage regressed");

    $display("BINS wait_one=%0d wait_many=%0d swaps=%0d wait_cancel=%0d",
             scoreboard.wait_one, scoreboard.wait_many, scoreboard.swaps, scoreboard.wait_cancel);
    $display("PASS: %0d edges, %0d accepted, %0d delivered, %0d reset drop, 0 pending",
             scoreboard.beats, scoreboard.accepted, scoreboard.delivered, scoreboard.cancelled);
    $finish;
  end

  initial begin
    #1000;
    $fatal(1, "FAIL: drain timeout");
  end
endmodule
