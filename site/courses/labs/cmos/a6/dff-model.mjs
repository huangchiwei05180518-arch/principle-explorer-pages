import {runDeck} from "../spice-session.mjs";

const model = `.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)
.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)
.temp 25
.subckt inv in out vdd
Mp out in vdd vdd PDEV W=2u L=.18u
Mn out in 0 0 NDEV W=1u L=.18u
.ends inv
.subckt tg a b en enb vdd
Mn a en b 0 NDEV W=1u L=.18u
Mp a enb b vdd PDEV W=2u L=.18u
.ends tg
.subckt latch d q en enb vdd
Xin d x en enb vdd tg
Xi1 x xb vdd inv
Xi2 xb loop vdd inv
Xfb loop x enb en vdd tg
Xi3 xb q vdd inv
Cx x 0 3f
Cxb xb 0 3f
Cloop loop 0 3f
Cq q 0 10f
.ends latch`;
export const edgeTime = 2000;
const threshold = 0.9;
const ns = ps => (ps/1000).toFixed(3)+"n";
const change = (ps,from,to) => `${ns(ps-10)} ${from} ${ns(ps+10)} ${to}`;
const phase = (node,code) => `V${node} ${node} 0 PWL(${code})`;

function makeDeck(rise,fall) {
  const data = "0 0 "+change(rise,0,1.8)+(fall==null?"":" "+change(fall,1.8,0));
  return [
    "Static master slave DFF timing test","Vdd vdd 0 1.8",model,
    phase("d",data),
    phase("clk","0 0 "+change(edgeTime,0,1.8)),
    phase("m","0 1.8 "+change(2020,1.8,0)),phase("mb","0 0 "+change(2020,0,1.8)),
    phase("s","0 1.8 "+change(400,1.8,0)+" "+change(2080,0,1.8)),
    phase("sb","0 0 "+change(400,0,1.8)+" "+change(2080,1.8,0)),
    "Xm d qm m mb vdd latch","Xs qm q s sb vdd latch",
    ".tran .5p 3n 0 .5p",".save v(d) v(clk) v(qm) v(q)",".end","",
  ].join("\n");
}

export async function simulate(rise,fall=null) {
  const deck=makeDeck(rise,fall);
  const wave=await runDeck(deck);
  const columns=Object.fromEntries(wave.variableNames.map((key,i)=>[key,wave.data[i].values]));
  const time=columns.time.map(seconds=>seconds*1e12);
  const values=key=>columns[`v(${key})`];
  function crossings(key,rising,after=1500) {
    const trace=values(key);
    const points=[];
    for(let i=1;i<time.length;i++) {
      if(time[i]<after) continue;
      const a=trace[i-1], b=trace[i];
      const crosses=rising ? a<threshold && b>=threshold : a>threshold && b<=threshold;
      if(crosses) points.push(time[i-1]+(time[i]-time[i-1])*(threshold-a)/(b-a));
    }
    return points;
  }
  const clk=crossings("clk",true)[0];
  const qCross=crossings("q",true,clk);
  const qFall=crossings("q",false,clk);
  return {deck,time,values,clk,qCross:qCross[0]??null,delay:qCross.length?qCross[0]-clk:null,
          dRise:crossings("d",true)[0],dFall:crossings("d",false)[0]??null,
          stored:values("q").at(-1), qHighThroughout:qCross.length===1 && !qFall.length};
}

