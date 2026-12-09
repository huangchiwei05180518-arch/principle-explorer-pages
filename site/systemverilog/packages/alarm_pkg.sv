package alarm_pkg;
  localparam logic [7:0] ALARM_THRESHOLD = 8'd60;

  typedef struct packed {
    logic       valid;
    logic [7:0] value;
  } reading_t;
endpackage
