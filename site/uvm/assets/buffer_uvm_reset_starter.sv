`timescale 1ns/1ps
module course_buffer(
  input logic clk, rst, in_valid, out_ready,
  input logic [3:0] in_data,
  output logic in_ready, out_valid,
  output logic [3:0] out_data
);
  logic full = 0;
  assign in_ready = !full || out_ready;
  assign out_valid = full;
  always_ff @(posedge clk) begin
    if (rst) full <= 0;
    else if (in_valid && in_ready) begin
      full <= 1;
      out_data <= $test$plusargs("CORRUPT") ? (in_data ^ 4'h1) : in_data;
    end else if (out_ready) full <= 0;
  end
endmodule

interface course_link(input logic clk);
  logic rst = 1, in_valid = 0, out_ready = 0;
  logic in_ready, out_valid;
  logic [3:0] in_data, out_data;
endinterface

package course_uvm;
  import uvm_pkg::*;
  `include "uvm_macros.svh"

  class payload_item extends uvm_sequence_item;
    `uvm_object_utils(payload_item)
    bit [3:0] data;
    bit accepted;
    function new(string name = "payload_item"); super.new(name); endfunction
  endclass

  class control_item extends uvm_sequence_item;
    `uvm_object_utils(control_item)
    bit ready, reset;
    function new(string name = "control_item"); super.new(name); endfunction
  endclass

  class send_payload extends uvm_sequence #(payload_item);
    bit [3:0] data;
    function new(string name = "send_payload"); super.new(name); endfunction
    task body();
      payload_item req, rsp;
      req = payload_item::type_id::create("req");
      start_item(req);
      req.data = data;
      finish_item(req);
      get_response(rsp);
      if (!rsp.accepted || rsp.data != data)
        `uvm_fatal("RESPONSE", "Expected an accepted response for this request")
    endtask
  endclass

  class set_control extends uvm_sequence #(control_item);
    bit ready, reset;
    function new(string name = "set_control"); super.new(name); endfunction
    task body();
      control_item req;
      req = control_item::type_id::create("req");
      start_item(req);
      req.ready = ready;
      req.reset = reset;
      finish_item(req);
    endtask
  endclass

  class payload_driver extends uvm_driver #(payload_item);
    `uvm_component_utils(payload_driver)
    virtual course_link bus;
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    task run_phase(uvm_phase phase);
      payload_item req, rsp;
      forever begin
        seq_item_port.get_next_item(req);
        @(negedge bus.clk);
        bus.in_valid = 1;
        bus.in_data = req.data;
        do @(posedge bus.clk); while (!bus.rst && !bus.in_ready);
        rsp = payload_item::type_id::create("rsp");
        rsp.set_id_info(req);
        rsp.data = req.data;
        rsp.accepted = !bus.rst;
        seq_item_port.item_done(rsp);
        @(negedge bus.clk);
        bus.in_valid = 0;
      end
    endtask
  endclass

  class control_driver extends uvm_driver #(control_item);
    `uvm_component_utils(control_driver)
    virtual course_link bus;
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    task run_phase(uvm_phase phase);
      control_item req;
      forever begin
        seq_item_port.get_next_item(req);
        @(negedge bus.clk);
        bus.rst = req.reset;
        bus.out_ready = req.ready;
        seq_item_port.item_done();
      end
    endtask
  endclass

  typedef struct packed {
    int beat;
    logic reset, in_valid, in_ready, out_valid, out_ready;
    logic [3:0] in_data, out_data;
  } edge_sample;

  class buffer_monitor extends uvm_component;
    `uvm_component_utils(buffer_monitor)
    virtual course_link bus;
    uvm_analysis_port #(edge_sample) samples;
    function new(string name, uvm_component parent);
      super.new(name, parent);
      samples = new("samples", this);
    endfunction
    task run_phase(uvm_phase phase);
      edge_sample sample;
      int beat = 0;
      forever begin
        @(posedge bus.clk);
        beat++;
        sample = '{beat, bus.rst, bus.in_valid, bus.in_ready, bus.out_valid,
                    bus.out_ready, bus.in_data, bus.out_data};
        samples.write(sample);
      end
    endtask
  endclass

  class buffer_checker extends uvm_subscriber #(edge_sample);
    `uvm_component_utils(buffer_checker)
    bit [3:0] expected[$];
    int accepted, delivered, cancelled, stalls;
    bit hit_transfer, hit_replace, hit_cancel;
    bit waiting;
    bit [3:0] held_data;
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    function void write(edge_sample t);
      bit push, pop;
      bit [3:0] next_value;
      if (t.reset) begin
        if (expected.size() > 0)
          `uvm_info("COURSE_TRACE", $sformatf("beat %0d reset cancelled %0d pending", t.beat, expected.size()), UVM_LOW)
        if (waiting && expected.size() > 0) hit_cancel = 1;
        // Lab 03: replace the following guard with your reset accounting.
        // Preserve lifetime counters and discard history from before reset.
        if (expected.size() != 0)
          `uvm_fatal("RESET_TODO", $sformatf("beat %0d: account for the pending transfer on reset", t.beat))
        return;
      end
      if (waiting && (!t.out_valid || t.out_data !== held_data))
        `uvm_fatal("HOLD", $sformatf("beat %0d changed a stalled transfer", t.beat))
      if (t.out_valid !== (expected.size() != 0) ||
          t.in_ready !== ((expected.size() == 0) || t.out_ready))
        `uvm_fatal("HANDSHAKE", $sformatf("beat %0d: interface flags disagree with the model", t.beat))
      push = t.in_valid && t.in_ready;
      pop = t.out_valid && t.out_ready;
      if (pop) begin
        if (expected.size() == 0)
          `uvm_fatal("EXTRA_OUTPUT", $sformatf("unexpected output at beat %0d", t.beat))
        next_value = expected.pop_front();
        if (t.out_data !== next_value)
          `uvm_fatal("DATA_MISMATCH", $sformatf("beat %0d expected %0d got %0d", t.beat, next_value, t.out_data))
        delivered++;
        hit_transfer = 1;
      end
      if (push) begin
        expected.push_back(t.in_data);
        accepted++;
      end
      if (push && pop) begin
        hit_replace = 1;
        `uvm_info("COURSE_TRACE", $sformatf("beat %0d delivered %0d and accepted %0d", t.beat, t.out_data, t.in_data), UVM_LOW)
      end
      waiting = t.out_valid && !t.out_ready;
      if (waiting) begin
        stalls++;
        held_data = t.out_data;
      end
    endfunction
  endclass

  class course_env extends uvm_env;
    `uvm_component_utils(course_env)
    uvm_sequencer #(payload_item) payload_sqr;
    uvm_sequencer #(control_item) control_sqr;
    payload_driver sender;
    control_driver control;
    buffer_monitor monitor;
    buffer_checker scoreboard;
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    function void build_phase(uvm_phase phase);
      virtual course_link bus;
      super.build_phase(phase);
      if (!uvm_config_db #(virtual course_link)::get(this, "", "bus", bus) || bus == null)
        `uvm_fatal("INTERFACE", "No course_link for the environment")
      payload_sqr = new("payload_sqr", this);
      control_sqr = new("control_sqr", this);
      sender = payload_driver::type_id::create("sender", this);
      control = control_driver::type_id::create("control", this);
      monitor = buffer_monitor::type_id::create("monitor", this);
      scoreboard = buffer_checker::type_id::create("scoreboard", this);
      sender.bus = bus;
      control.bus = bus;
      monitor.bus = bus;
    endfunction
    function void connect_phase(uvm_phase phase);
      sender.seq_item_port.connect(payload_sqr.seq_item_export);
      control.seq_item_port.connect(control_sqr.seq_item_export);
      monitor.samples.connect(scoreboard.analysis_export);
    endfunction
  endclass

  class buffer_scenario extends uvm_sequence;
    uvm_sequencer #(payload_item) payload_sqr;
    uvm_sequencer #(control_item) control_sqr;
    buffer_checker scoreboard;
    string mode;
    function new(string name = "buffer_scenario"); super.new(name); endfunction
    task send(bit [3:0] data);
      send_payload one = new;
      one.data = data;
      one.start(payload_sqr);
    endtask
    task drive(bit ready, bit reset);
      set_control one = new;
      one.ready = ready;
      one.reset = reset;
      one.start(control_sqr);
    endtask
    task body();
      drive(mode == "SMOKE", 0);
      send(2);
      case (mode)
        "SMOKE": send(9);
        "REPLACE": begin
          wait (scoreboard.stalls > 0);
          fork
            send(9);
            drive(1, 0);
          join
        end
        "CANCEL": begin
          wait (scoreboard.stalls > 0);
          drive(0, 1);
          wait (scoreboard.cancelled == 1);
          drive(1, 0);
          send(9);
        end
        default: `uvm_fatal("CASE", {"Unknown case: ", mode})
      endcase
    endtask
  endclass

  class buffer_course_test extends uvm_test;
    `uvm_component_utils(buffer_course_test)
    course_env env;
    virtual course_link bus;
    string mode = "SMOKE";
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    function void build_phase(uvm_phase phase);
      super.build_phase(phase);
      if (!uvm_config_db #(virtual course_link)::get(this, "", "bus", bus) || bus == null)
        `uvm_fatal("INTERFACE", "No course_link for the test")
      uvm_config_db #(virtual course_link)::set(this, "env", "bus", bus);
      env = course_env::type_id::create("env", this);
      void'($value$plusargs("CASE=%s", mode));
    endfunction
    task run_phase(uvm_phase phase);
      buffer_scenario scenario = new;
      int expected_delivery = mode == "CANCEL" ? 1 : 2;
      phase.raise_objection(this);
      repeat (2) @(posedge bus.clk);
      scenario.payload_sqr = env.payload_sqr;
      scenario.control_sqr = env.control_sqr;
      scenario.scoreboard = env.scoreboard;
      scenario.mode = mode;
      scenario.start(null);
      wait (env.scoreboard.delivered == expected_delivery && env.scoreboard.expected.size() == 0);
      repeat (2) @(negedge bus.clk); // Leave one more monitored rising edge before ending.
      phase.drop_objection(this);
    endtask
    function void check_phase(uvm_phase phase);
      int expected_cancel = mode == "CANCEL" ? 1 : 0;
      if (env.scoreboard.accepted != 2 || env.scoreboard.delivered != 2 - expected_cancel ||
          env.scoreboard.cancelled != expected_cancel || env.scoreboard.expected.size() != 0 ||
          (mode == "REPLACE" && !env.scoreboard.hit_replace) ||
          (mode == "CANCEL" && !env.scoreboard.hit_cancel))
        `uvm_fatal("ACCOUNTING", "Expected transfers or observations missing")
      `uvm_info("COURSE_COVER", $sformatf("transfer=%0d replace=%0d cancel=%0d",
        env.scoreboard.hit_transfer, env.scoreboard.hit_replace, env.scoreboard.hit_cancel), UVM_LOW)
      `uvm_info("COURSE_PASS", $sformatf("%s accepted=%0d delivered=%0d cancelled=%0d",
        mode, env.scoreboard.accepted, env.scoreboard.delivered, env.scoreboard.cancelled), UVM_LOW)
    endfunction
  endclass
endpackage

module tb;
  import uvm_pkg::*;
  import course_uvm::*;
  bit clk = 0;
  always #5 clk = !clk;
  course_link bus(clk);
  course_buffer dut(clk, bus.rst, bus.in_valid, bus.out_ready, bus.in_data,
                    bus.in_ready, bus.out_valid, bus.out_data);
  initial begin
    uvm_config_db #(virtual course_link)::set(null, "uvm_test_top", "bus", bus);
    run_test("buffer_course_test");
  end
  initial begin
    #500;
    $fatal(1, "Timeout waiting for UVM course completion");
  end
endmodule
