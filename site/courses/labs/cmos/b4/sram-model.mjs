import {runDeck} from "../spice-session.mjs";
const tail=`Cq q 0 10f
Cqb qb 0 10f
Cbl bl 0 20f
Cblb blb 0 20f
.ic v(q)=0 v(qb)=1.8 v(bl)=1.8 v(blb)=1.8
.model N NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)
.model P PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)
.model PASS SW(RON=10 ROFF=1e12 VT=.9 VH=.05)
.temp 25
.tran 1p 2n 0 1p UIC
.save v(q) v(qb) v(bl) v(blb) v(wl)
.end`;

export function makeDeck(cell,operation,widthPS){
    const done=1000+widthPS;
    const pulse=`Vwl wl 0 PWL(0 0 996p 0 1004p 1.8 ${done-4}p 1.8 ${done+4}p 0)`;
    const driver=operation==="read"?
        `Vpc pc 0 PWL(0 1.8 790p 1.8 810p 0)
Spre1 bl vdd pc 0 PASS
Spre2 blb vdd pc 0 PASS`:
        `Vwe we 0 PWL(0 0 390p 0 410p 1.8 1490p 1.8 1510p 0)
Swrite1 bl vdd we 0 PASS
Swrite2 blb 0 we 0 PASS`;
    return `6T SRAM ${cell.id} ${operation} ${widthPS} ps
VDD vdd 0 1.8
${pulse}
${driver}
MP1 q qb vdd vdd P W=1u L=.18u
MN1 q qb 0 0 N W=2u L=.18u
MP2 qb q vdd vdd P W=1u L=.18u
MN2 qb q 0 0 N W=2u L=.18u
MA1 bl wl q 0 N W=${cell.width}u L=.18u
MA2 blb wl qb 0 N W=${cell.width}u L=.18u
${tail}
`;
}

export async function simulate(cell,operation,widthPS) {
    const deck=makeDeck(cell,operation,widthPS);
    const wave=await runDeck(deck);
    const cols=Object.fromEntries(wave.variableNames.map((name,i)=>[name,wave.data[i].values]));
    const time=cols.time.map(t=>t*1e12);
    const values=name=>cols["v("+name+")"];
    if(time.length<100 || time.at(-1)<1999.99 ||
       ["q","qb","bl","blb","wl"].some(key=>values(key).some(v=>!Number.isFinite(v)))) throw Error("Invalid simulation "+cell.id);
    const pair=name=>values(name).at(-1);
    function at(name,t){
        const i=time.findIndex(x=>x>=t);
        if(i<1)throw Error("missing interpolation samples");
        const v=values(name);
        return v[i-1]+(v[i]-v[i-1])*(t-time[i-1])/(time[i]-time[i-1]);
    }
    const peak=Math.max(...values("q"));
    const differential=at("blb",1100)-at("bl",1100);
    const success=pair("q")>=1.62 && pair("qb")<=.18;
    return {deck,time,values,peak,differential,success,qFinal:pair("q"),qbFinal:pair("qb")};
}


export async function dcSweep(width,wl){
    const name = wl ? "read" : "hold";
    const deck=`6T symmetric SRAM half-cell ${name}
VDD vdd 0 1.8
Vin in 0 0
Vbl bl 0 1.8
Vwl wl 0 ${wl}
Mp out in vdd vdd P W=1u L=.18u
Mn out in 0 0 N W=2u L=.18u
Ma bl wl out 0 N W=${width}u L=.18u
.model N NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)
.model P PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)
.temp 25
.dc Vin 0 1.8 0.001
.save v(in) v(out)
.end
`;
    const wave=await runDeck(deck);
    const columns=Object.fromEntries(wave.variableNames.map((name,i)=>[name,wave.data[i].values]));
    const x=columns["v(in)"],y=columns["v(out)"];
    if(x.length!==1801 || y.some((v,i)=>!Number.isFinite(v)||(i>0 && v-y[i-1]>1e-7)))throw Error("Invalid DC results "+name);
    return {deck,x,y};
}
