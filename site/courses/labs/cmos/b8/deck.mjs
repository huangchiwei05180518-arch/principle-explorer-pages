const tail=`.model N NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)
.model P PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)
.model PASS SW(RON=10 ROFF=1e12 VT=.9 VH=.05)
.temp 25
.tran 1p 2n 0 1p UIC`;

export function build8T(bit,selected) {
    const q=1.8*bit,qb=1.8-q;
    const wordLine=selected?"PWL(0 0 996p 0 1004p 1.8 1396p 1.8 1404p 0)":"0";
    return `8T SRAM read bit=${bit} selected=${selected}
VDD vdd 0 1.8
Vwwl wwl 0 0
Vwbl wbl 0 1.8
Vwblb wblb 0 1.8
Vrwl rwl 0 ${wordLine}
Vpc pc 0 PWL(0 1.8 790p 1.8 810p 0)
Spre rbl vdd pc 0 PASS
MP1 q qb vdd vdd P W=1u L=.18u
MN1 q qb 0 0 N W=2u L=.18u
MP2 qb q vdd vdd P W=1u L=.18u
MN2 qb q 0 0 N W=2u L=.18u
MA1 wbl wwl q 0 N W=1u L=.18u
MA2 wblb wwl qb 0 N W=1u L=.18u
MR1 rbl rwl rx 0 N W=1u L=.18u
MR2 rx qb 0 0 N W=1u L=.18u
Cq q 0 10f
Cqb qb 0 10f
Crbl rbl 0 20f
.ic v(q)=${q} v(qb)=${qb} v(rbl)=1.8 v(rx)=0
${tail}
.save v(q) v(qb) v(rbl) v(rwl)
.end
`;
}

