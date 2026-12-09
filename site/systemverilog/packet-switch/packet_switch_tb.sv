package packet_types_pkg;
  timeunit 1ns;
  timeprecision 1ps;

  localparam int unsigned MAX_PAYLOAD = 4;
  typedef bit [7:0] packet_byte_t;
  typedef struct packed {
    logic valid;
    logic ready;
    logic [7:0] data;
  } packet_sample_t;

  class packet;
    rand bit dst;
    rand int unsigned len;
    rand packet_byte_t payload[];

    constraint wire_shape {
      len inside {[1:MAX_PAYLOAD]};
      payload.size() == len;
    }

    function packet snapshot();
      packet result = new();
      result.dst = dst;
      result.len = len;
      result.payload = payload;
      return result;
    endfunction

    function packet_byte_t wire_at(int unsigned index);
      if (index == 0)
        return {dst, 7'(len)};
      return payload[index - 1];
    endfunction
  endclass

  class long_port_one_packet extends packet;
    constraint port_one_long {
      dst == 1;
      len >= 2;
    }
  endclass

  function automatic long_port_one_packet make_primary();
    long_port_one_packet primary = new();
    int solved;
    primary.payload = new[2];
    solved = primary.randomize() with {len == 2;};
    if (solved == 0 || primary.dst != 1 || primary.len != 2 || primary.payload.size() != 2)
      $fatal(1, "MODEL_FAIL solved=%0d dst=%0d len=%0d payload_size=%0d",
             solved, primary.dst, primary.len, primary.payload.size());
    // Keep the worked trace identical for every reader.
    primary.payload[0] = 8'd21;
    primary.payload[1] = 8'd34;
    return primary;
  endfunction

  class packet_assembler;
    packet partial;
    int unsigned received;
    string channel;

    function new(string channel);
      this.channel = channel;
    endfunction

    function packet accept(packet_byte_t data);
      packet complete;
      if (partial == null) begin
        partial = new();
        partial.dst = data[7];
        partial.len = int'(data[6:0]);
        if (!(partial.len inside {[1:MAX_PAYLOAD]}))
          $fatal(1, "FORMAT_FAIL %s header=%0d len=%0d", channel, data, partial.len);
        partial.payload = new[partial.len];
        received = 0;
        return null;
      end
      partial.payload[received] = data;
      received++;
      if (received < partial.len)
        return null;
      complete = partial;
      partial = null;
      return complete;
    endfunction

    function string progress();
      if (partial == null)
        return "idle";
      return $sformatf("dst=%0d payload=%0d/%0d", partial.dst, received, partial.len);
    endfunction
  endclass

  task automatic check_packet_model();
    long_port_one_packet original = make_primary();
    packet published = original.snapshot();
    packet restored;
    packet_assembler parser = new("round trip");
    int solved;

    $display("MODEL dst=%0d len=%0d bytes=%0d,%0d,%0d",
             published.dst, published.len, published.wire_at(0),
             published.wire_at(1), published.wire_at(2));
    solved = original.randomize() with {dst == 0;};
    if (solved != 0)
      $fatal(1, "MODEL_FAIL contradictory destination was accepted");
    $display("CONFLICT dst=0 rejected");
    solved = original.randomize() with {len == 5;};
    if (solved != 0)
      $fatal(1, "MODEL_FAIL inherited maximum length was ignored");
    $display("CONFLICT len=5 rejected");
    original.payload[1] = 8'd99;
    if (published.payload[1] != 8'd34)
      $fatal(1, "MODEL_FAIL published payload changed");
    $display("SNAPSHOT original=%0d published=%0d", original.payload[1], published.payload[1]);

    for (int unsigned index = 0; index <= published.len; index++) begin
      restored = parser.accept(published.wire_at(index));
      if (index < published.len && restored != null)
        $fatal(1, "MODEL_FAIL parser completed before the last payload");
    end
    if (restored == null || restored.dst != 1 || restored.len != 2 ||
        restored.payload.size() != 2 || restored.payload[0] != 8'd21 || restored.payload[1] != 8'd34)
      $fatal(1, "MODEL_FAIL round trip changed the packet");
    $display("MODEL_PASS round trip dst=1 len=2 payload=21,34");
  endtask
endpackage

interface packet_link(input logic clk);
  timeunit 1ns;
  timeprecision 1ps;
  import packet_types_pkg::*;

  logic drive_valid = 1'b0;
  logic [7:0] drive_data = '0;
  logic drive_ready = 1'b1;
  packet_sample_t sampled;

  modport source (input clk, sampled, output drive_valid, drive_data);
  modport sink (input clk, sampled, output drive_ready);
  modport observer (input clk, sampled);
endinterface

package packet_env_pkg;
  timeunit 1ns;
  timeprecision 1ps;
  import packet_types_pkg::*;

  class packet_generator;
    std::mailbox #(packet) requests;
    int unsigned planned;

    function new(std::mailbox #(packet) requests);
      this.requests = requests;
    endfunction

    task run(int seed, bit sweep_lengths);
      long_port_one_packet primary = make_primary();
      packet other = primary.snapshot();
      packet candidate = new();
      other.dst = 0;
      requests.put(primary.snapshot());
      requests.put(other);
      planned = 2;
      if (sweep_lengths) begin
        int solved;
        candidate.srandom(seed);
        for (int unsigned length = 1; length <= MAX_PAYLOAD; length++) begin
          candidate.payload = new[length];
          for (int port = 0; port < 2; port++) begin
            solved = candidate.randomize() with {len == local::length; dst == bit'(local::port);};
            if (solved == 0 || candidate.payload.size() != length ||
                candidate.dst != bit'(port) || candidate.len != length)
              $fatal(1, "MODEL_FAIL length sweep could not produce a legal packet");
            requests.put(candidate.snapshot());
            planned++;
          end
        end
      end
      requests.put(null);
    endtask
  endclass

  class packet_driver;
    virtual packet_link.source vif;
    std::mailbox #(packet) requests;
    bit done;

    function new(virtual packet_link.source vif, std::mailbox #(packet) requests);
      this.vif = vif;
      this.requests = requests;
    endfunction

    task run();
      packet next_packet;
      forever begin
        requests.get(next_packet);
        if (next_packet == null) begin
          vif.drive_valid = 0;
          done = 1;
          return;
        end
        for (int unsigned index = 0; index <= next_packet.len; index++) begin
          vif.drive_data = next_packet.wire_at(index);
          vif.drive_valid = 1;
          do begin
            @(posedge vif.clk);
            #1;
          end while (!vif.sampled.ready);
          @(negedge vif.clk);
        end
      end
    endtask
  endclass

  class packet_monitor;
    virtual packet_link.observer vif;
    packet_assembler assembler;

    function new(virtual packet_link.observer vif, string channel);
      this.vif = vif;
      assembler = new(channel);
    endfunction

    function packet capture();
      if (vif.sampled.valid && vif.sampled.ready)
        return assembler.accept(packet_byte_t'(vif.sampled.data));
      return null;
    endfunction
  endclass

  class packet_scoreboard;
    packet due0[$], due1[$];
    int unsigned accepted, matched, matched0, matched1;

    function void expect_packet(packet item);
      if (item.dst)
        due1.push_back(item);
      else
        due0.push_back(item);
      accepted++;
    endfunction

    function void compare_packet(int port, packet actual, int tick);
      packet expected;
      if (actual.dst != bit'(port))
        $fatal(1, "ROUTE_FAIL tick=%0d port=%0d expected_port=%0d", tick, port, actual.dst);
      if (port == 0) begin
        if (due0.size() == 0)
          $fatal(1, "UNEXPECTED_PACKET tick=%0d port=0", tick);
        expected = due0[0];
      end else begin
        if (due1.size() == 0)
          $fatal(1, "UNEXPECTED_PACKET tick=%0d port=1", tick);
        expected = due1[0];
      end
      if (actual.len != expected.len)
        $fatal(1, "LENGTH_FAIL tick=%0d port=%0d expected=%0d actual=%0d",
               tick, port, expected.len, actual.len);
      foreach (expected.payload[index]) begin
        if (actual.payload[index] != expected.payload[index])
          $fatal(1, "DATA_FAIL tick=%0d port=%0d byte=%0d expected=%0d actual=%0d",
                 tick, port, index + 1, expected.payload[index], actual.payload[index]);
      end
      if (port == 0) begin
        void'(due0.pop_front());
        matched0++;
      end else begin
        void'(due1.pop_front());
        matched1++;
      end
      matched++;
      $display("MATCH tick=%0d port=%0d dst=%0d len=%0d", tick, port, actual.dst, actual.len);
    endfunction
  endclass

  class packet_env;
    packet_generator generator;
    packet_driver driver;
    packet_monitor ingress, output0, output1;
    packet_scoreboard scoreboard;
    virtual packet_link.sink sink1;

    function new(virtual packet_link in_link, virtual packet_link out0_link,
                 virtual packet_link out1_link);
      std::mailbox #(packet) requests = new();
      generator = new(requests);
      driver = new(in_link, requests);
      ingress = new(in_link, "IN");
      output0 = new(out0_link, "OUT0");
      output1 = new(out1_link, "OUT1");
      scoreboard = new();
      sink1 = out1_link;
    endfunction

    task stall_output1_once();
      repeat (2) begin
        do begin
          @(posedge sink1.clk);
          #1;
        end while (!(sink1.sampled.valid && sink1.sampled.ready));
      end
      @(negedge sink1.clk);
      sink1.drive_ready = 0;
      @(negedge sink1.clk);
      sink1.drive_ready = 1;
    endtask

    function string describe_handshake(packet_sample_t sample);
      if (!sample.valid)
        return "idle";
      if (sample.ready)
        return $sformatf("take(%0d)", sample.data);
      return $sformatf("hold(%0d)", sample.data);
    endfunction

    task observe_and_drain(bit trace);
      packet item;
      int unsigned quiet = 0;
      int unsigned deadline = generator.planned * (MAX_PAYLOAD + 4) + 8;

      for (int unsigned tick = 1; tick <= deadline; tick++) begin
        @(posedge ingress.vif.clk);
        #1;
        if (trace)
          $display("TRACE tick=%0d in=%s out0=%s out1=%s", tick,
                   describe_handshake(ingress.vif.sampled),
                   describe_handshake(output0.vif.sampled), describe_handshake(output1.vif.sampled));
        item = ingress.capture();
        if (item != null)
          scoreboard.expect_packet(item);
        item = output0.capture();
        if (item != null)
          scoreboard.compare_packet(0, item, tick);
        item = output1.capture();
        if (item != null)
          scoreboard.compare_packet(1, item, tick);

        if (driver.done && scoreboard.accepted == generator.planned &&
            scoreboard.matched == generator.planned &&
            scoreboard.due0.size() == 0 && scoreboard.due1.size() == 0 &&
            ingress.assembler.partial == null &&
            output0.assembler.partial == null && output1.assembler.partial == null &&
            !ingress.vif.sampled.valid && !output0.vif.sampled.valid && !output1.vif.sampled.valid) begin
          quiet++;
          if (quiet == 2)
            return;
        end else begin
          quiet = 0;
        end
      end
      $display("DRAIN_WAIT planned=%0d accepted=%0d matched=%0d driver_done=%0b",
               generator.planned, scoreboard.accepted, scoreboard.matched, driver.done);
      $display("DRAIN_WAIT in=[%s] out0=[%s] out1=[%s]",
               ingress.assembler.progress(), output0.assembler.progress(), output1.assembler.progress());
      $fatal(1, "DRAIN_TIMEOUT tick=%0d pending0=%0d pending1=%0d",
             deadline, scoreboard.due0.size(), scoreboard.due1.size());
    endtask

    task run(int seed, bit trace, bit sweep_lengths);
      generator.run(seed, sweep_lengths);
      fork
        driver.run();
        stall_output1_once();
        observe_and_drain(trace);
      join
      $display("ENV_PASS accepted=%0d matched=%0d port0=%0d port1=%0d pending=0",
               scoreboard.accepted, scoreboard.matched, scoreboard.matched0, scoreboard.matched1);
    endtask
  endclass
endpackage

module packet_switch_tb;
  timeunit 1ns;
  timeprecision 1ps;
  import packet_types_pkg::*;
  import packet_env_pkg::*;

  logic clk = 0, rst_n = 0;
  packet_link in_link(clk), out0_link(clk), out1_link(clk);
  logic in_ready;
  logic [1:0] raw_valid, raw_ready, observed_valid;
  logic [1:0][7:0] raw_data, observed_data;
  bit swap_ports, flip_data, drop_last;
  int unsigned raw_port1_beats;
  logic fault_beat;

  always #5 clk = ~clk;

  packet_switch dut (
    .clk(clk), .rst_n(rst_n), .in_valid(in_link.drive_valid), .in_ready(in_ready),
    .in_data(in_link.drive_data), .out_valid(raw_valid), .out_ready(raw_ready), .out_data(raw_data)
  );

  // Perturb only the testbench connections when a fault is requested.
  assign raw_ready = swap_ports ? {out0_link.drive_ready, out1_link.drive_ready}
                                : {out1_link.drive_ready, out0_link.drive_ready};
  assign fault_beat = raw_port1_beats == 2;
  assign observed_valid = swap_ports ? {raw_valid[0], raw_valid[1]}
                        : {raw_valid[1] && !(drop_last && fault_beat), raw_valid[0]};
  assign observed_data[0] = swap_ports ? raw_data[1] : raw_data[0];
  assign observed_data[1] = swap_ports ? raw_data[0]
                          : raw_data[1] ^ ((flip_data && fault_beat) ? 8'h01 : 8'h00);

  always @(posedge clk) begin
    // Preserve the pin values used by this edge before DUT register updates.
    in_link.sampled   = '{in_link.drive_valid, in_ready, in_link.drive_data};
    out0_link.sampled = '{observed_valid[0], out0_link.drive_ready, observed_data[0]};
    out1_link.sampled = '{observed_valid[1], out1_link.drive_ready, observed_data[1]};
  end

  always_ff @(posedge clk) begin
    if (!rst_n)
      raw_port1_beats <= 0;
    else if (raw_valid[1] && raw_ready[1])
      raw_port1_beats <= raw_port1_beats + 1;
  end

  assert property (@(posedge clk) disable iff (!rst_n) $onehot0(raw_valid))
    else $fatal(1, "SWITCH_FAIL more than one output valid");
  for (genvar port = 0; port < 2; port++) begin : g_hold
    assert property (@(posedge clk) disable iff (!rst_n)
      raw_valid[port] && !raw_ready[port] |=> raw_valid[port] && $stable(raw_data[port]))
      else $fatal(1, "SWITCH_FAIL output %0d changed while stalled", port);
  end

  initial begin
    static packet_env env = new(in_link, out0_link, out1_link);
    static int seed = 42;
    static string fault = "none";
    void'($value$plusargs("SEED=%d", seed));
    if ($test$plusargs("MODEL_ONLY")) begin
      check_packet_model();
    end else begin
      void'($value$plusargs("FAULT=%s", fault));
      case (fault)
        "none": ;
        "wrong_port": swap_ports = 1;
        "corrupt": flip_data = 1;
        "drop": drop_last = 1;
        default: $fatal(1, "UNKNOWN_FAULT %s", fault);
      endcase
      repeat (2) @(negedge clk);
      rst_n = 1;
      env.run(seed, $test$plusargs("TRACE"), $test$plusargs("SWEEP_LENGTHS"));
    end
    $finish;
  end
endmodule
