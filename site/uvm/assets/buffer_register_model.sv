`timescale 1ns/1ps
interface register_link(input logic clk);
  logic rst = 1, valid = 0, write_en = 0, addr = 0;
  logic [7:0] wdata = 0, rdata;
endinterface

module buffer_register_bank(register_link io);
  logic enabled = 0;
  always_ff @(posedge io.clk) begin
    if (io.rst) enabled <= 0;
    else if (io.valid && io.write_en && io.addr == 0) enabled <= io.wdata[0];
  end
  assign io.rdata = io.addr == 0 ? {7'b0, enabled} : {7'b0, !enabled};
endmodule

package register_course;
  import uvm_pkg::*;
  `include "uvm_macros.svh"

  class register_item extends uvm_sequence_item;
    `uvm_object_utils(register_item)
    bit wr, addr;
    bit [7:0] data;
    function new(string name = "register_item"); super.new(name); endfunction
  endclass

  class register_driver extends uvm_driver #(register_item);
    `uvm_component_utils(register_driver)
    virtual register_link io;
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    task run_phase(uvm_phase phase);
      register_item req;
      forever begin
        seq_item_port.get_next_item(req);
        @(negedge io.clk);
        io.valid = 1;
        io.write_en = req.wr;
        io.addr = req.addr;
        io.wdata = req.data;
        @(posedge io.clk);
        if (!req.wr) req.data = io.rdata;
        seq_item_port.item_done();
        @(negedge io.clk);
        io.valid = 0;
      end
    endtask
  endclass

  class register_monitor extends uvm_component;
    `uvm_component_utils(register_monitor)
    virtual register_link io;
    uvm_analysis_port #(register_item) bus_events;
    function new(string name, uvm_component parent);
      super.new(name, parent);
      bus_events = new("bus_events", this);
    endfunction
    task run_phase(uvm_phase phase);
      register_item obs;
      forever begin
        @(posedge io.clk);
        if (!io.rst && io.valid) begin
          obs = new;
          obs.wr = io.write_en;
          obs.addr = io.addr;
          obs.data = obs.wr ? io.wdata : io.rdata;
          `uvm_info("COURSE_BUS", $sformatf("%s address=%0d value=%0d",
            obs.wr ? "WRITE" : "READ", obs.addr, obs.data), UVM_LOW)
          bus_events.write(obs);
        end
      end
    endtask
  endclass

  class register_adapter extends uvm_reg_adapter;
    function new(string name = "adapter");
      super.new(name);
      provides_responses = 0; // A blocking driver updates the original request for reads.
    endfunction
    virtual function uvm_sequence_item reg2bus(const ref uvm_reg_bus_op rw);
      register_item t = new;
      if (rw.addr > 1)
        `uvm_fatal("REG_ADDRESS", "This device only implements addresses 0 and 1")
      t.addr = rw.addr[0];
      t.wr = (rw.kind == UVM_WRITE);
      t.data = rw.data[7:0];
      return t;
    endfunction
    virtual function void bus2reg(uvm_sequence_item bus_item, ref uvm_reg_bus_op rw);
      register_item t;
      if (!$cast(t, bus_item)) begin
        rw.status = UVM_NOT_OK;
        return;
      end
      rw.kind = t.wr ? UVM_WRITE : UVM_READ;
      rw.addr = {63'b0, t.addr};
      rw.data = {56'b0, t.data};
      rw.status = UVM_IS_OK;
    endfunction
  endclass

  class one_bit_register extends uvm_reg;
    uvm_reg_field flag;
    function new(string name = "one_bit_register"); super.new(name, 8, UVM_NO_COVERAGE); endfunction
    function void build(string access, bit reset_value, bit volatile_field);
      flag = new("flag");
      flag.configure(this, 1, 0, access, volatile_field, uvm_reg_data_t'(reset_value), 1, 0, 0);
    endfunction
  endclass

  class buffer_reg_block extends uvm_reg_block;
    one_bit_register ctrl, status_reg;
    function new(string name = "buffer_reg_block"); super.new(name, UVM_NO_COVERAGE); endfunction
    function void build();
      ctrl = new("CTRL");
      ctrl.configure(this, null, "");
      ctrl.build("RW", 0, 0);
      status_reg = new("STATUS");
      status_reg.configure(this, null, "");
      status_reg.build("RO", 1, 1);
      default_map = create_map("csr", 0, 1, UVM_LITTLE_ENDIAN, 1);
      default_map.add_reg(ctrl, 'h0, "RW");
      default_map.add_reg(status_reg, 'h1, "RO");
      lock_model();
    endfunction
  endclass

  class raw_control_write extends uvm_sequence #(register_item);
    function new(string name = "raw_control_write"); super.new(name); endfunction
    task body();
      register_item req = new;
      start_item(req);
      req.wr = 1;
      req.addr = 0;
      req.data = 0;
      finish_item(req);
    endtask
  endclass

  class register_course_test extends uvm_test;
    `uvm_component_utils(register_course_test)
    virtual register_link io;
    uvm_sequencer #(register_item) sqr;
    register_driver drv;
    register_monitor mon;
    register_adapter adapter;
    uvm_reg_predictor #(register_item) predictor;
    buffer_reg_block model;
    function new(string name, uvm_component parent); super.new(name, parent); endfunction
    function void build_phase(uvm_phase phase);
      if (!uvm_config_db #(virtual register_link)::get(this, "", "io", io))
        `uvm_fatal("REG_CONFIG", "Missing bus")
      sqr = new("sqr", this);
      drv = register_driver::type_id::create("drv", this);
      mon = register_monitor::type_id::create("mon", this);
      predictor = new("predictor", this);
      adapter = new;
      model = new;
      model.build();
      drv.io = io;
      mon.io = io;
    endfunction
    function void connect_phase(uvm_phase phase);
      drv.seq_item_port.connect(sqr.seq_item_export);
      model.default_map.set_sequencer(sqr, adapter);
      model.default_map.set_auto_predict(0);
      predictor.map = model.default_map;
      predictor.adapter = adapter;
      if (!$test$plusargs("NO_PREDICT")) mon.bus_events.connect(predictor.bus_in);
    endfunction
    task run_phase(uvm_phase phase);
      uvm_status_e status;
      uvm_reg_data_t value;
      raw_control_write raw = new;
      phase.raise_objection(this);
      wait (!io.rst);
      model.reset();
      model.ctrl.set(1);
      if (model.ctrl.get_mirrored_value() !== 0 || io.rdata !== 0)
        `uvm_fatal("MODEL_ONLY", "set() should change only the desired value")
      model.ctrl.update(status);
      @(negedge io.clk);
      if (status != UVM_IS_OK || model.ctrl.get_mirrored_value() !== 1)
        `uvm_fatal("MIRROR", "Expected predicted CTRL=1 after the bus write")
      model.status_reg.read(status, value, UVM_FRONTDOOR);
      if (status != UVM_IS_OK || value !== 0)
        `uvm_fatal("STATUS", "Enabled device should report STATUS=0")
      raw.start(sqr);
      @(negedge io.clk);
      if (model.ctrl.get_mirrored_value() !== 0)
        `uvm_fatal("RAW_PREDICT", "Expected monitor to predict the raw bus write")
      model.status_reg.read(status, value, UVM_FRONTDOOR);
      if (status != UVM_IS_OK || value !== 1)
        `uvm_fatal("STATUS", "Disabled device should report STATUS=1")
      `uvm_info("COURSE_RAL_PASS", "desired->frontdoor->observed mirror; raw CTRL write; STATUS 0 then 1", UVM_LOW)
      phase.drop_objection(this);
    endtask
  endclass
endpackage

module tb;
  import uvm_pkg::*;
  import register_course::*;
  bit clk = 0;
  always #5 clk = !clk;
  register_link io(clk);
  buffer_register_bank dut(io);
  initial begin
    repeat (2) @(negedge clk);
    io.rst = 0;
  end
  initial begin
    uvm_config_db #(virtual register_link)::set(null, "uvm_test_top", "io", io);
    run_test("register_course_test");
  end
  initial begin
    #500;
    $fatal(1, "Register lab timed out");
  end
endmodule
