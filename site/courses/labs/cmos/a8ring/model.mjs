import {runDeck} from "../spice-session.mjs";

export function ringDeck(fanout){
    if(![1,3].includes(fanout))throw new RangeError("Expected FO1 or FO3");
    const stages=["s1","s2","s3"];
    const connection=stages.map((output,i)=>`Xring${i+1} ${stages[(i+2)%3]} ${output} vdd 0 INV`).join("\n");
    const loads=fanout===3?stages.flatMap((node,i)=>[1,2].map(j=>`Xload${i+1}${j} ${node} d${i+1}${j} vdd 0 INV`)).join("\n"):"";
    return `Three-stage teaching ring FO${fanout}
VDD vdd 0 1.8
.model N NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)
.model P PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)
.subckt INV a y vdd gnd
MN y a gnd gnd N W=1u L=.18u
MP y a vdd vdd P W=2u L=.18u
Cinput a gnd 5f
Coutput y gnd 3f
.ends INV
${connection}
${loads}
.ic v(s1)=1.8 v(s2)=0 v(s3)=0
.temp 25
.tran .5p 4n 0 .5p UIC
.save v(s1) v(s2) v(s3)
.end
`;
}

export function measureRing(time,values){
    if(time.length!==values.length||time.length<2)throw Error("Missing samples");
    const edges=[];
    for(let i=1;i<time.length;i++){
        if(time[i]>1000&&values[i]>=.9&&values[i-1]<.9){
            edges.push(time[i-1]+(.9-values[i-1])/(values[i]-values[i-1])*(time[i]-time[i-1]));
        }
    }
    const last=edges.slice(-5);
    if(last.length<5)throw Error("Not enough rising edges");
    const periods=last.slice(1).map((edge,i)=>edge-last[i]);
    const period=periods.reduce((total,interval)=>total+interval,0)/periods.length;
    return {edges:last,periods,period,frequency:1000/period,stageDelay:period/6};
}

export async function simulateRing(fanout){
    const deck=ringDeck(fanout);
    const wave=await runDeck(deck);
    const cols=Object.fromEntries(wave.variableNames.map((name,i)=>[name,wave.data[i].values]));
    const time=cols.time.map(t=>t*1e12);
    const traces=Object.fromEntries(["s1","s2","s3"].map(name=>[name,cols["v("+name+")"]]));
    return {deck,time,traces,...measureRing(time,traces.s3)};
}
