import {runDeck} from "../spice-session.mjs";

export const caseDelays={"early":20,"normal":45,"late":70,"disabled":45};
export function makeSenseDeck(bit,condition){
  const enable=condition!=="disabled";
  const sense=1000+caseDelays[condition];
  const timing=(at,before,after)=>`PWL(0 ${before} ${at-3}p ${before} ${at+3}p ${after})`;
  return `SRAM sense 6T bit=${bit} case=${condition}
VDD vdd 0 1.8
VPC pc 0 ${timing(850,1.8,0)}
VWL wl 0 PWL(0 0 997p 0 1003p 1.8 ${sense-3}p 1.8 ${sense+3}p 0)
VSA sa 0 ${enable?timing(sense,0,1.8):"0"}
SPL bl vdd pc 0 PCSW
SPR blb vdd pc 0 PCSW
SEq bl blb pc 0 PCSW
MP1 q qb vdd vdd P W=1u L=.18u
MN1 q qb 0 0 N W=2u L=.18u
MP2 qb q vdd vdd P W=1u L=.18u
MN2 qb q 0 0 N W=2u L=.18u
MA1 bl wl q 0 N W=1u L=.18u
MA2 blb wl qb 0 N W=1u L=.18u
MIL s sa bl vdd P W=2u L=.18u
MIR sb sa blb vdd P W=2u L=.18u
MSPL s sb vdd vdd P W=1u L=.18u
MSPR sb s vdd vdd P W=1u L=.18u
MSNL s sb tail 0 N W=2u L=.18u
MSNR sb s tail 0 N W=2u L=.18u
MT tail sa 0 0 N W=4u L=.18u
Cbl bl 0 100f
Cblb blb 0 100f
Cq q 0 10f
Cqb qb 0 10f
Cs s 0 5f
Csb sb 0 5f
Ct tail 0 1f
.ic v(q)=${bit*1.8} v(qb)=${(1-bit)*1.8} v(bl)=1.8 v(blb)=1.8 v(s)=1.8 v(sb)=1.8 v(tail)=1.8
.model N NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)
.model P PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)
.model PCSW SW(RON=10 ROFF=1e12 VT=.9 VH=.05)
.temp 25
.tran .5p 1.4n 0 .5p UIC
.save v(pc) v(wl) v(sa) v(bl) v(blb) v(s) v(sb) v(q) v(qb)
.end
`;
}

export async function simulateSense(bit,condition){
  const deck=makeSenseDeck(bit,condition);
  const wave=await runDeck(deck);
  const cols=Object.fromEntries(wave.variableNames.map((name,i)=>[name,wave.data[i].values]));
  const time=cols.time.map(t=>t*1e12);
  const voltage=name=>cols["v("+name+")"];
  const sense=1000+caseDelays[condition];
  const sample=sense-3;
  const at=time.findIndex(t=>t>=sample);
  if(at<1||time.at(-1)<1399.9)throw Error("Incomplete sense trace");
  const fraction=(sample-time[at-1])/(time[at]-time[at-1]);
  const valueAt=name=>voltage(name)[at-1]+fraction*(voltage(name)[at]-voltage(name)[at-1]);
  const delta=valueAt("blb")-valueAt("bl");
  const captured=valueAt("sb")-valueAt("s");
  const finalS=voltage("s").at(-1), finalSB=voltage("sb").at(-1);
  const rail=Math.min(finalS,finalSB)<=.18&&Math.max(finalS,finalSB)>=1.62;
  const held=bit===1?voltage("q").at(-1)>1.62:voltage("q").at(-1)<.18;
  return {deck,time,voltage,sense,sample,delta,captured,finalS,finalSB,rail,held};
}
