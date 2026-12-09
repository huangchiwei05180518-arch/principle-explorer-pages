export const cases={
  open:{rsub:600,recover:false},
  ring:{rsub:150,recover:false},
  reset:{rsub:600,recover:true}
};

export function netlist(key) {
 const {rsub,recover}=cases[key];
 return [
  "A3 two-BJT latch-up "+key,
  "* A3 p.15 Fig.6.12(b). Idealized parasitic SCR, not a PDK model.",
  ".model parasitic_n NPN (IS=1e-15 BF=40 VAF=100 CJE=2f CJC=1f)",
  ".model parasitic_p PNP (IS=1e-15 BF=40 VAF=100 CJE=2f CJC=1f)",
  "VSUP supply 0 "+(recover?"PWL(0 0 .5n 1.8 8n 1.8 8.1n 0 10n 0 10.1n 1.8 14n 1.8)":"PWL(0 0 .5n 1.8 14n 1.8)"),
  "Rlimit supply rail 120",
  "Rwell rail well 600",
  "Rsub sub 0 "+rsub,
  "QP sub well rail parasitic_p",
  "QN well sub 0 parasitic_n",
  "IIN 0 sub PULSE(0 1.5m 2n 40p 40p 1n 30n)",
  ".tran 10p 14n",
  ".save v(rail) v(well) v(sub) i(VSUP)",
  ".end",""
 ].join("\n");
}
