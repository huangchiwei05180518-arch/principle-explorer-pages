module packet_switch (
  input  logic                clk,
  input  logic                rst_n,
  input  logic                in_valid,
  output logic                in_ready,
  input  logic [7:0]          in_data,
  output logic [1:0]          out_valid,
  input  logic [1:0]          out_ready,
  output logic [1:0][7:0]     out_data
);
  timeunit 1ns;
  timeprecision 1ps;

  logic full, slot_dst, packet_dst;
  logic [7:0] slot_data;
  logic [6:0] remaining;

  assign out_valid = !full ? 2'b00 : (slot_dst ? 2'b10 : 2'b01);
  assign out_data = {slot_data, slot_data};
  assign in_ready = !full || out_ready[slot_dst];

  always_ff @(posedge clk) begin
    if (!rst_n) begin
      full       <= 1'b0;
      slot_dst   <= 1'b0;
      slot_data  <= '0;
      packet_dst <= 1'b0;
      remaining  <= '0;
    end else if (in_ready) begin
      // An empty or departing slot can be replaced on this edge.
      full <= in_valid;
      if (in_valid) begin
        slot_data <= in_data;
        if (remaining == 0) begin
          // A header carries the destination and the number of payload beats.
          packet_dst <= in_data[7];
          slot_dst   <= in_data[7];
          remaining  <= in_data[6:0];
        end else begin
          slot_dst  <= packet_dst;
          remaining <= remaining - 7'd1;
        end
      end
    end
  end
endmodule
