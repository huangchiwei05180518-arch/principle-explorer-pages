export const variant=k=>k==="series"?"series":"single";
export const transistorRows=side=>{
 const s=side==="series"?"b":"a",x="x"+s,y="y"+s,f="f"+s;
 return [
  ["MPre"+s,x,"phi","vdd","vdd","PDEV",".5u",".18u"],
  ["MData"+s,x,"a",f,"0","NDEV","1u",".18u"],
  ["MFoot"+s,f,"phi","0","0","NDEV","1u",".18u"],
  ["MInvP"+s,y,x,"vdd","vdd","PDEV","1.5u",".18u"],
  ["MInvN"+s,y,x,"0","0","NDEV",".5u",".18u"],
  ...(s==="a"?[["MKeepa",x,y,"vdd","vdd","PDEV",".5u","1.8u"]]:[
   ["MLimitb","k","0","vdd","vdd","PDEV",".5u","1.62u"],
   ["MKeepb",x,y,"k","vdd","PDEV",".5u",".18u"]])
 ];
};
const signal=["v(phi)","v(a)","v(xa)","v(ya)","v(xb)","v(yb)","v(k)"];
export const deck=()=>[
 "Zhou A5 p5-12 Fig. 8.34 paired feedback keepers; devices and timing illustrative",
 "VDD vdd 0 1.8","VPHI phi 0 PWL(0 0 1n 0 1.02n 1.8 5n 1.8 5.02n 0 6n 0)",
 "VA a 0 PWL(0 0 2n 0 2.02n 1.8 4.8n 1.8 4.82n 0 6n 0)",
 ...["single","series"].flatMap((key,i)=>{const s=i?"b":"a";return [
  ...transistorRows(key).map(r=>r.slice(0,6).join(" ")+" W="+r[6]+" L="+r[7]),
  "CX"+s+" x"+s+" 0 18f","CY"+s+" y"+s+" 0 7f"
 ];}),
 ".model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)",
 ".model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)",
 ".tran 2p 6n 0 2p",".save "+signal.join(" "),".end",""
].join("\n");
export function check(wave){
 const [time,...data]=["time",...signal].map(n=>wave.data.find(x=>x.name.toLowerCase()===n)?.values);
 if(!time?.length||data.some(x=>x?.length!==time.length))throw Error("缺少模擬資料");
 const samples=[.8,1.8,2.15,4.5,4.9,5.8].map(ns=>{
  const j=time.findIndex(t=>t>=ns*1e-9);if(j<0)throw Error("找不到取樣點");return {ns,v:data.map(s=>s[j])};
 });
 const hi=x=>x>1.65,lo=x=>x<.15,held=([, ,xa,ya,xb,yb])=>hi(xa)&&lo(ya)&&hi(xb)&&lo(yb),updated=([, ,xa,ya,xb,yb])=>lo(xa)&&hi(ya)&&lo(xb)&&hi(yb);
 if(![0,1,5].every(i=>held(samples[i].v))||!hi(samples[1].v[0])||!lo(samples[1].v[1])||
  !updated(samples[3].v)||!updated(samples[4].v)||!hi(samples[3].v[0])||!hi(samples[3].v[1])||
  !lo(samples[5].v[0]))throw Error("未重現保持、評估和下一次預充");
 return {time,data,samples};
}
export const csv=({time,data})=>["time_s,phi_V,A_V,Xa_V,Ya_V,Xb_V,Yb_V,K_V",
 ...Array.from(time,(t,i)=>[t,...data.map(s=>s[i])].join(","))].join("\n")+"\n";
