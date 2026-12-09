export const cases={
 one:{label:"只選 S2，D2＝1",select:[2],data:[2]},
 zero:{label:"只選 S6，D6＝0（D2＝1 未選）",select:[6],data:[2]},
 multi:{label:"同時選 S2、S6，D2＝0、D6＝1（不是合法 MUX 選擇）",select:[2,6],data:[6]}
};
export const valid=k=>Object.hasOwn(cases,k)?k:"one";
export const rows=[
 ["MP0","w0","phi","vdd","vdd","PDEV","2u"],
 ["MP1","w1","phi","vdd","vdd","PDEV","2u"],
 ...Array.from({length:8},(_,i)=>[
    ["MS"+i,"w"+(i>>2),"s"+i,"n"+i,"0","NDEV","1u"],
    ["MD"+i,"n"+i,"d"+i,"0","0","NDEV","1u"]
 ]).flat(),
 ["MPY0","y","w0","vdd","vdd","PDEV","3u"],
 ["MPY1","y","w1","vdd","vdd","PDEV","3u"],
 ["MNY0","y","w0","ny","0","NDEV","1u"],
 ["MNY1","ny","w1","0","0","NDEV","1u"]
];
const signals=["v(phi)","v(w0)","v(w1)","v(y)","v(s2)","v(d2)","v(s6)","v(d6)"];
const traceKeys=["time",...signals];
export function deck(key){
 const c=cases[valid(key)];
 return [
  "A5 p5-11 Figure 9.29 Compound domino: "+valid(key)+" (illustrative only)",
  "VDD vdd 0 1.8","VPHI phi 0 PWL(0 0 1n 0 1.02n 1.8 5n 1.8 5.02n 0 6n 0)",
  ...Array.from({length:8},(_,i)=>"VS"+i+" s"+i+" 0 "+(c.select.includes(i)?1.8:0)),
  ...Array.from({length:8},(_,i)=>"VD"+i+" d"+i+" 0 "+(c.data.includes(i)?"PWL(0 0 1.25n 0 1.30n 1.8 4.9n 1.8 4.92n 0 6n 0)":0)),
  ...rows.map(r=>r.slice(0,6).join(" ")+" W="+r[6]+" L=.18u"),
  "CW0 w0 0 20f","CW1 w1 0 20f","CY y 0 7f",
  ".model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)",".model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)",
  ".tran 2p 6n 0 2p",".save "+signals.join(" "),".end",""
 ].join("\n");
}
export function check(wave,key){
 const c=cases[valid(key)], [time,...data]=traceKeys.map(n=>wave.data.find(r=>r.name.toLowerCase()===n)?.values);
 if(!time?.length||data.some(a=>a?.length!==time.length))throw Error("少了取樣資料");
 const pick=ns=>{
  const i=time.findIndex(s=>s>=ns*1e-9);
  if(i<1)throw Error("找不到取樣點");
  return {ns,v:data.map(s=>s[i])};
 };
 const samples=[.8,1.15,1.5,4.8,4.95,5.8].map(pick);
 const selected=c.select.filter(i=>c.data.includes(i));
 const lowBank=[selected.some(i=>i<4),selected.some(i=>i>=4)];
 const near=(a,b)=>Math.abs(a-b)<.13;
 for(const {v} of samples.slice(0,2))if(!near(v[1],1.8)||!near(v[2],1.8)||!near(v[3],0)||!near(v[5],0)||!near(v[7],0))
 throw Error("預充或資料變化前的狀態不符");
 const settled=samples[3].v, reset=samples[4].v, next=samples[5].v;
 if(!near(reset[0],1.8)||!near(reset[5],0)||!near(reset[7],0)||
 !reset.slice(1,4).every((v,i)=>near(v,settled[i+1]))||
 ![0,1.8,1.8,0].every((v,i)=>near(v,next[i]))||!near(next[5],0)||!near(next[7],0))
 throw Error("資料必須先回低，動態節點等到下一次預充才復位。");
 const expected=[1.8,lowBank[0]?0:1.8,lowBank[1]?0:1.8,selected.length?1.8:0,
 c.select.includes(2)?1.8:0,c.data.includes(2)?1.8:0,c.select.includes(6)?1.8:0,c.data.includes(6)?1.8:0];
 if(settled.some((a,i)=>!near(a,expected[i])))throw Error("評估後端點不符");
 return {time,data,samples};
}
export const raw=({time,data})=>["time_s,phi_V,W0_V,W1_V,Y_V,S2_V,D2_V,S6_V,D6_V",
 ...Array.from(time,(t,i)=>[t,...data.map(a=>a[i])].join(","))].join("\n")+"\n";
