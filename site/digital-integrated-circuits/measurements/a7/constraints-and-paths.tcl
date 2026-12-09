set src $::env(DIC_SOURCE)
read_liberty $src/prelayout/NangateOpenCellLibrary_typical.lib
read_verilog $src/physical/ripple/routed.v
link_design adder4
read_spef $src/physical/ripple/routed.spef
create_clock -name clk -period $::env(DIC_PERIOD) [get_ports clk]
set_clock_uncertainty 0.025 [get_clocks clk]
set_input_delay $::env(DIC_INPUT_DELAY) -clock clk [get_ports {a* b* cin}]
set_output_delay $::env(DIC_OUTPUT_DELAY) -clock clk [get_ports {result*}]
set_input_transition 0.05 [get_ports {a* b* cin}]
set_load 0.005 [get_ports {result*}]
set_propagated_clock [get_clocks clk]
puts "=== SETUP REG -> REG ==="
report_checks -from [all_registers -output_pins] -to [all_registers -data_pins] -path_delay max -fields {slew cap input net} -digits 5
puts "=== HOLD REG -> REG ==="
report_checks -from [all_registers -output_pins] -to [all_registers -data_pins] -path_delay min -digits 5
puts "=== INPUT -> REG ==="
report_checks -from [get_ports {a* b* cin}] -to [all_registers -data_pins] -path_delay max -digits 5
puts "=== REG -> OUTPUT ==="
report_checks -from [all_registers -output_pins] -to [get_ports {result*}] -path_delay max -digits 5
exit
