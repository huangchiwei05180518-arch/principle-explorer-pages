module alarm_check
  import alarm_pkg::reading_t;
(
  input  reading_t sample,
  output logic     alarm
);
  assign alarm = sample.valid &&
                 (sample.value >= alarm_pkg::ALARM_THRESHOLD);
endmodule
