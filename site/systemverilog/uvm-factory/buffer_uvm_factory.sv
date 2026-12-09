`timescale 1ns/1ps
module one_slot_buffer (
  input  logic       clk, rst,
  input  logic       in_valid, out_ready,
  input  logic [3:0] in_data,
  output logic       in_ready, out_valid,
  output logic [3:0] out_data
);
  logic full;
  logic [3:0] slot;

  assign in_ready  = !full || out_ready;
  assign out_valid = full;
  assign out_data  = slot;

  always_ff @(posedge clk) begin
    if (rst) begin
      full <= 1'b0;
      slot <= 4'd0;
    end else if (in_valid && in_ready) begin
      full <= 1'b1;
      slot <= in_data;
    end else if (out_valid && out_ready) begin
      full <= 1'b0;
    end
  end
endmodule

interface rv_link(input logic clk);
  logic rst = 1'b1;
  logic in_valid = 1'b0, out_ready = 1'b0;
  logic [3:0] in_data = 4'd0;
  logic in_ready, out_valid;
  logic [3:0] out_data;

  modport drive_view (
    input clk, in_ready,
    output in_valid, in_data
  );
  modport watch_view (
    input clk, rst,
    input in_valid, in_ready, in_data,
    input out_valid, out_ready, out_data
  );
endinterface

package buffer_test_pkg;
  import uvm_pkg::*;
  `include "uvm_macros.svh"

  localparam int ITEM_COUNT = 2;

  typedef enum {DEMO_INSTANCE, DEMO_TYPE, DEMO_NEW, DEMO_WRONG_PATH} factory_demo_t;
  localparam factory_demo_t SELECTED_CASE = DEMO_INSTANCE;

  typedef struct packed {
    time at_ns;
    logic rst, in_valid, in_ready, out_valid, out_ready;
    logic [3:0] in_data, out_data;
  } edge_sample_t;

  class buffer_item extends uvm_sequence_item;
    logic [3:0] data;

    function new(string name = "buffer_item");
      super.new(name);
    endfunction
  endclass

  typedef uvm_sequencer #(buffer_item) buffer_sequencer;

  class two_requests extends uvm_sequence #(buffer_item);
    function new(string name = "two_requests");
      super.new(name);
    endfunction

    task send(input logic [3:0] data);
      buffer_item item = new();
      start_item(item);
      item.data = data;
      finish_item(item);
    endtask

    task body();
      send(4'd2);
      send(4'd9);
    endtask
  endclass

  class buffer_driver extends uvm_driver #(buffer_item);
    virtual rv_link.drive_view vif;

    function new(string name, uvm_component parent);
      super.new(name, parent);
    endfunction

    function void build_phase(uvm_phase phase);
      virtual rv_link bus;
      super.build_phase(phase);
      if (!uvm_config_db #(virtual rv_link)::get(this, "", "bus", bus))
        `uvm_fatal("VIF_CONFIG",
          $sformatf("%s: missing field bus (virtual rv_link); check set() type, path and key before run_test",
                    get_full_name()))
      if (bus == null)
        `uvm_fatal("VIF_NULL",
          $sformatf("%s: field bus found but no interface is bound", get_full_name()))
      vif = bus;
    endfunction

    task run_phase(uvm_phase phase);
      buffer_item item;
      forever begin
        @(negedge vif.clk);
        seq_item_port.try_next_item(item);
        if (item == null) begin
          vif.in_valid = 1'b0;
        end else begin
          vif.in_valid = 1'b1;
          vif.in_data  = item.data;
          do @(posedge vif.clk); while (vif.in_ready !== 1'b1);
          `uvm_info("ACK", $sformatf("%0d ns accepted %0d", $time, item.data), UVM_LOW)
          seq_item_port.item_done();
        end
      end
    endtask
  endclass

  class buffer_monitor extends uvm_monitor;
    `uvm_component_utils(buffer_monitor)
    virtual rv_link.watch_view vif;
    uvm_analysis_port #(edge_sample_t) samples;

    function new(string name, uvm_component parent);
      super.new(name, parent);
      samples = new("samples", this);
    endfunction

    function void build_phase(uvm_phase phase);
      virtual rv_link bus;
      super.build_phase(phase);
      if (!uvm_config_db #(virtual rv_link)::get(this, "", "bus", bus))
        `uvm_fatal("VIF_CONFIG",
          $sformatf("%s: missing field bus (virtual rv_link); check set() type, path and key before run_test",
                    get_full_name()))
      if (bus == null)
        `uvm_fatal("VIF_NULL",
          $sformatf("%s: field bus found but no interface is bound", get_full_name()))
      vif = bus;
    endfunction

    virtual function void observe(input edge_sample_t e);
    endfunction

    task run_phase(uvm_phase phase);
      edge_sample_t e;
      forever begin
        @(posedge vif.clk);
        e.at_ns = $time;
        e.rst = vif.rst;
        e.in_valid = vif.in_valid;
        e.in_ready = vif.in_ready;
        e.in_data = vif.in_data;
        e.out_valid = vif.out_valid;
        e.out_ready = vif.out_ready;
        e.out_data = vif.out_data;
        observe(e);
        samples.write(e);
      end
    endtask
  endclass

  class stall_monitor extends buffer_monitor;
    `uvm_component_utils(stall_monitor)
    int stalled_edges = 0;

    function new(string name, uvm_component parent);
      super.new(name, parent);
    endfunction

    virtual function void observe(input edge_sample_t e);
      if (e.rst === 1'b0 && e.in_valid === 1'b1 && e.in_ready === 1'b0)
        stalled_edges++;
    endfunction
  endclass

  class buffer_agent extends uvm_agent;
    buffer_sequencer sqr;
    buffer_driver drv;
    buffer_monitor mon;

    function new(string name, uvm_component parent);
      super.new(name, parent);
    endfunction

    function void build_phase(uvm_phase phase);
      virtual rv_link bus;
      uvm_active_passive_enum mode;
      super.build_phase(phase);
      if (!uvm_config_db #(uvm_active_passive_enum)::get(this, "", "mode", mode))
        `uvm_fatal("AGENT_MODE", $sformatf("%s: set mode explicitly", get_full_name()))
      is_active = mode;
      if (!uvm_config_db #(virtual rv_link)::get(this, "", "bus", bus))
        `uvm_fatal("AGENT_BUS", $sformatf("%s: missing bus setting", get_full_name()))
      if (bus == null)
        `uvm_fatal("AGENT_BUS", $sformatf("%s: bus is unbound", get_full_name()))

      uvm_config_db #(virtual rv_link)::set(this, "mon", "bus", bus);
      if (SELECTED_CASE == DEMO_NEW && get_is_active() == UVM_PASSIVE)
        mon = new("mon", this);
      else
        mon = buffer_monitor::type_id::create("mon", this);
      if (get_is_active() == UVM_ACTIVE) begin
        uvm_config_db #(virtual rv_link)::set(this, "drv", "bus", bus);
        sqr = new("sqr", this);
        drv = new("drv", this);
      end
    endfunction

    function void connect_phase(uvm_phase phase);
      if (get_is_active() == UVM_ACTIVE)
        drv.seq_item_port.connect(sqr.seq_item_export);
    endfunction
  endclass

  class tap_audit extends uvm_subscriber #(edge_sample_t);
    int unsigned accepted = 0, delivered = 0;

    function new(string name, uvm_component parent);
      super.new(name, parent);
    endfunction

    function void write(input edge_sample_t t);
      if (t.rst !== 1'b0) return;
      if (t.in_valid === 1'b1 && t.in_ready === 1'b1) accepted++;
      if (t.out_valid === 1'b1 && t.out_ready === 1'b1) delivered++;
    endfunction

    function bit complete();
      return accepted == ITEM_COUNT && delivered == ITEM_COUNT;
    endfunction
  endclass

  class buffer_scoreboard extends uvm_scoreboard;
    uvm_analysis_imp #(edge_sample_t, buffer_scoreboard) samples;
    int unsigned accepted = 0, delivered = 0, errors = 0;
    bit pending, guard_armed, guard_seen, guard_clean;
    logic [3:0] expected;
    bit have_edge;
    time last_edge;

    function new(string name, uvm_component parent);
      super.new(name, parent);
      samples = new("samples", this);
    endfunction

    function logic [3:0] planned_value(input int unsigned index);
      case (index)
        0: return 4'd2;
        1: return 4'd9;
        default: return 'x;
      endcase
    endfunction

    function void fail(input string message);
      errors++;
      `uvm_error("LEDGER", message)
    endfunction

    function void write(input edge_sample_t e);
      bit is_guard_edge;

      // This ledger expects one snapshot per rising edge of its one clock.
      if (have_edge && e.at_ns == last_edge)
        `uvm_fatal("DUP_SAMPLE",
          $sformatf("%0d ns: ledger received two snapshots for one rising edge", e.at_ns))
      have_edge = 1;
      last_edge = e.at_ns;

      if (e.rst === 1'b1) begin
        pending = 0;
        return;
      end
      if ($isunknown({e.rst, e.in_valid, e.in_ready,
                      e.out_valid, e.out_ready}))
        fail($sformatf("%0d ns unknown handshake control", e.at_ns));

      is_guard_edge = guard_armed && !guard_seen;
      // Consume the previous item before recording a simultaneous new one.
      if (e.out_valid && e.out_ready) begin
        delivered++;
        `uvm_info("OUT", $sformatf("%0d ns out %0d", e.at_ns, e.out_data), UVM_LOW)
        if (!pending)
          fail($sformatf("%0d ns unexpected output %0d", e.at_ns, e.out_data));
        else if (e.out_data !== expected)
          fail($sformatf("%0d ns expected %0d, got %0d", e.at_ns, expected, e.out_data));
        pending = 0;
      end
      if (e.in_valid && e.in_ready) begin
        `uvm_info("IN", $sformatf("%0d ns in %0d", e.at_ns, e.in_data), UVM_LOW)
        if (accepted >= ITEM_COUNT || e.in_data !== planned_value(accepted))
          fail($sformatf("%0d ns unexpected input %0d", e.at_ns, e.in_data));
        accepted++;
        if (pending)
          fail($sformatf("%0d ns input into occupied slot", e.at_ns));
        expected = e.in_data;
        pending = 1;
      end

      if (is_guard_edge) begin
        guard_clean = (e.in_valid === 1'b0) &&
                      (e.out_ready === 1'b1) &&
                      (e.out_valid === 1'b0);
        `uvm_info("GUARD", $sformatf("%0d ns quiet=%0b", e.at_ns, guard_clean), UVM_LOW)
        guard_seen = 1;
      end else if (accepted == ITEM_COUNT &&
                   delivered == ITEM_COUNT && !pending) begin
        guard_armed = 1;
      end
    endfunction

    function void check_phase(uvm_phase phase);
      if (accepted != ITEM_COUNT || delivered != ITEM_COUNT ||
          pending || !guard_seen || !guard_clean)
        fail($sformatf("accepted=%0d delivered=%0d pending=%0b guard_seen=%0b quiet=%0b",
                       accepted, delivered, pending, guard_seen, guard_clean));
    endfunction

  endclass

  class buffer_test extends uvm_test;
    `uvm_component_utils(buffer_test)

    buffer_agent source_agent, tap_agent;
    buffer_scoreboard sb;
    tap_audit audit;
    int factory_errors = 0;

    function new(string name, uvm_component parent);
      super.new(name, parent);
    endfunction

    function void build_phase(uvm_phase phase);
      uvm_factory factory;
      super.build_phase(phase);
      factory = uvm_factory::get();
      case (SELECTED_CASE)
        DEMO_INSTANCE:
          factory.set_inst_override_by_type(buffer_monitor::get_type(),
            stall_monitor::get_type(), "uvm_test_top.tap.mon");
        DEMO_TYPE, DEMO_NEW:
          factory.set_type_override_by_type(buffer_monitor::get_type(),
            stall_monitor::get_type());
        DEMO_WRONG_PATH:
          factory.set_inst_override_by_type(buffer_monitor::get_type(),
            stall_monitor::get_type(), "uvm_test_top.tap.monitor");
      endcase
      source_agent = new("source", this);
      tap_agent    = new("tap", this);
      sb           = new("sb", this);
      audit        = new("audit", this);
    endfunction

    function void connect_phase(uvm_phase phase);
      source_agent.mon.samples.connect(sb.samples);
      tap_agent.mon.samples.connect(audit.analysis_export);
    endfunction

    function void expect_monitor_type(input buffer_monitor mon, input bit expect_stall);
      stall_monitor with_stall;
      bit is_stall;
      is_stall = $cast(with_stall, mon);
      if (is_stall != expect_stall)
        `uvm_fatal("FACTORY_SCOPE",
          $sformatf("%s: expected %s, got %s", mon.get_full_name(),
            expect_stall ? "stall_monitor" : "buffer_monitor", mon.get_type_name()))
      `uvm_info("MONITOR_TYPE",
        $sformatf("%s uses %s", mon.get_full_name(), mon.get_type_name()), UVM_LOW)
    endfunction

    function void end_of_elaboration_phase(uvm_phase phase);
      if (source_agent.get_is_active() != UVM_ACTIVE ||
          source_agent.sqr == null || source_agent.drv == null)
        `uvm_fatal("MISSING_DRIVER", "source must be active for this test's sequence")
      if (tap_agent.get_is_active() != UVM_PASSIVE ||
          tap_agent.sqr != null || tap_agent.drv != null)
        `uvm_fatal("EXTRA_DRIVER", "tap must only observe this shared interface")
      expect_monitor_type(source_agent.mon,
        SELECTED_CASE == DEMO_TYPE || SELECTED_CASE == DEMO_NEW);
      expect_monitor_type(tap_agent.mon, SELECTED_CASE != DEMO_NEW);
    endfunction

    task run_phase(uvm_phase phase);
      two_requests seq = new();

      phase.raise_objection(this);
      #27;
      seq.start(source_agent.sqr);
      `uvm_info("SEQUENCE", $sformatf("%0d ns sequence returned", $time), UVM_LOW)
      wait (sb.guard_seen);
      phase.drop_objection(this);
    endtask

    function void check_stalls(input buffer_monitor mon);
      stall_monitor with_stall;
      if ($cast(with_stall, mon)) begin
        if (with_stall.stalled_edges != 2) begin
          factory_errors++;
          `uvm_error("STALLS", $sformatf("%s expected 2 stalled edges, got %0d",
                                          mon.get_full_name(), with_stall.stalled_edges))
        end else
          `uvm_info("STALLS", $sformatf("%s saw 2 stalled edges", mon.get_full_name()), UVM_LOW)
      end
    endfunction

    function void check_phase(uvm_phase phase);
      check_stalls(source_agent.mon);
      check_stalls(tap_agent.mon);
      if (!audit.complete())
        `uvm_error("TAP", $sformatf("passive observed in=%0d out=%0d; expected 2/2",
                                   audit.accepted, audit.delivered))
    endfunction

    function void report_phase(uvm_phase phase);
      if (sb.errors == 0 && audit.complete() && factory_errors == 0)
        `uvm_info("RESULT", "PASS: monitor selection and traffic verified", UVM_LOW)
    endfunction
  endclass
endpackage

module tb;
  import uvm_pkg::*;
  import buffer_test_pkg::*;

  logic clk = 1'b0;
  rv_link bus(clk);

  one_slot_buffer dut (
    .clk(bus.clk), .rst(bus.rst), .in_valid(bus.in_valid),
    .in_data(bus.in_data), .in_ready(bus.in_ready),
    .out_valid(bus.out_valid), .out_ready(bus.out_ready),
    .out_data(bus.out_data)
  );

  always #5 clk = ~clk;

  initial begin
    #10 bus.rst = 1'b0;
    #50 bus.out_ready = 1'b1;
  end

  initial begin
    uvm_config_db #(virtual rv_link)::set(null, "uvm_test_top.source", "bus", bus);
    uvm_config_db #(virtual rv_link)::set(null, "uvm_test_top.tap", "bus", bus);
    uvm_config_db #(uvm_active_passive_enum)::set(
      null, "uvm_test_top.source", "mode", UVM_ACTIVE);
    uvm_config_db #(uvm_active_passive_enum)::set(
      null, "uvm_test_top.tap", "mode", UVM_PASSIVE);
    run_test("buffer_test");
  end

  initial begin
    #120;
    $fatal(1, "FAIL: completion not reached by 120 ns");
  end
endmodule
