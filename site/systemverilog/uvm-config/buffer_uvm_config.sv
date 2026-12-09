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
        samples.write(e);
      end
    endtask
  endclass

  class buffer_scoreboard extends uvm_scoreboard;
    uvm_analysis_imp #(edge_sample_t, buffer_scoreboard) samples;
    int unsigned accepted = 0, delivered = 0, errors = 0;
    bit pending, guard_armed, guard_seen, guard_clean;
    logic [3:0] expected;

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

    function void report_phase(uvm_phase phase);
      if (errors == 0)
        `uvm_info("RESULT", "PASS: accepted=2 delivered=2 guard=1", UVM_LOW)
    endfunction
  endclass

  class buffer_test extends uvm_test;
    `uvm_component_utils(buffer_test)

    buffer_sequencer sqr;
    buffer_driver drv;
    buffer_monitor mon;
    buffer_scoreboard sb;

    function new(string name, uvm_component parent);
      super.new(name, parent);
    endfunction

    function void build_phase(uvm_phase phase);
      super.build_phase(phase);
      sqr = new("sqr", this);
      drv = new("drv", this);
      mon = new("mon", this);
      sb  = new("sb", this);
    endfunction

    function void connect_phase(uvm_phase phase);
      drv.seq_item_port.connect(sqr.seq_item_export);
      mon.samples.connect(sb.samples);
    endfunction

    task run_phase(uvm_phase phase);
      two_requests seq = new();

      phase.raise_objection(this);
      #27;
      seq.start(sqr);
      `uvm_info("SEQUENCE", $sformatf("%0d ns sequence returned", $time), UVM_LOW)
      wait (sb.guard_seen);
      phase.drop_objection(this);
    endtask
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
    uvm_config_db #(virtual rv_link)::set(null, "uvm_test_top.drv", "bus", bus);
    uvm_config_db #(virtual rv_link)::set(null, "uvm_test_top.mon", "bus", bus);
    run_test("buffer_test");
  end

  initial begin
    #120;
    $fatal(1, "FAIL: completion not reached by 120 ns");
  end
endmodule
