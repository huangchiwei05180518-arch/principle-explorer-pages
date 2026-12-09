export const fixedId="domino-fig927-fixed";
export const fig927Probes=[.8,1.055,1.2,4.8,5.8];
export const fig927Traces=[["v(clk)","φ"],["v(a)","A（固定高）"],["v(d1)","X（第一級）"],["v(d2)","Y（第二級）"]];
const inks=["#315780","#865726","#195849","#973b32"];
export function sampleFig927(v){
 return fig927Probes.map(ns=>{
  const j=v.time.findIndex(n=>n>=ns*1e-9);
  if(j<1)throw Error("取樣時間超出範圍");
  const r=(ns*1e-9-v.time[j-1])/(v.time[j]-v.time[j-1]);
  return [ns,...fig927Traces.map(([key])=>v[key][j-1]+r*(v[key][j]-v[key][j-1]))];
 });
}
export function validateFig927(v){
 const s=sampleFig927(v), [pre,early,fall,late,back]=s;
 const high=x=>x>1.65,low=x=>x<.19;
 if(!v["v(a)"].every(high)||!low(pre[1])||!high(pre[3])||!high(pre[4])||
    !high(early[1])||early[3]<1.2||early[4]>=1.25||
    !high(fall[1])||fall[3]>=.9||!low(fall[4])||!high(late[1])||!low(late[3])||!low(late[4])||
    !low(back[1])||!high(back[3])||!high(back[4]))throw Error("未重現兩級直接相接的內部競賽");
 return s;
}
export function fig927Plot(v){
 const x=n=>114+n*79,w=613,h=343,y=(i,z)=>75+i*60-z*17;
 const text=(xx,yy,s,anchor="start",attrs="")=>'<text x="'+xx+'" y="'+yy+'" text-anchor="'+anchor+'" '+attrs+'>'+s+'</text>';
 const line=(d,stroke,width=1,extra="")=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+width+'" fill="none" '+extra+'/>';
 const ticks=[0,1,2,3,4,5,6].map(n=>line("M"+x(n)+" 35V271","#dee6df")+text(x(n),288,String(n),"middle")).join("");
 const samples=sampleFig927(v);
 const selectedGuides=[samples[0],samples[3],samples[4]].map(row=>line("M"+x(row[0])+" 42V270","#87948d",1,'stroke-dasharray="3 4"')).join("");
 const rows=fig927Traces.map(([key,n],i)=>{
  const path=Array.from(v.time,(ts,j)=>(j?"L":"M")+x(ts*1e9).toFixed(2)+" "+y(i,v[key][j]).toFixed(2)).join("");
  return line("M"+x(0)+" "+y(i,0)+"H"+x(6),"#bac6bf")+text(12,y(i,.85),n,"start",'font-weight="650" fill="'+inks[i]+'"')+line(path,inks[i],2.2,'data-simulated="'+key+'"');
 }).join("");
 const expected=line("M"+x(1.02)+" "+y(3,1.8)+"H"+x(5),"#5c6481",1.5,'stroke-dasharray="6 4" data-expected="Y-high"');
 const indicators=samples.flatMap(([ns,clk,a,xx,yy])=>[
  '<circle cx="'+x(ns)+'" cy="'+y(2,xx)+'" r="3" fill="'+inks[2]+'"/>','<circle cx="'+x(ns)+'" cy="'+y(3,yy)+'" r="3" fill="'+inks[3]+'"/>'
 ]).join("");
 const body='<g fill="#233e38" font-family="system-ui,sans-serif" font-size="15"><rect width="'+w+'" height="'+h+'" fill="#fffdf7"/>'+
  text(12,22,"Fig. 9.27 · A 從預充前就固定為 1","start",'font-size="17" font-weight="650"')+
  text(595,21,"電壓：各列 0–1.8 V","end",'font-size="13"')+ticks+selectedGuides+rows+expected+indicators+
  text(603,305,"ns","end")+line("M19 316H51","#5c6481",1.5,'stroke-dasharray="6 4"')+
  text(60,320,"Y 應保持高：邏輯預期，非 SPICE 結果")+
  text(598,320,"實線：示意 SPICE 模擬","end")+"</g>";
 const aria="圖 9.27 模型：A 固定高，共用時脈；評估開始後 X、Y 下落，Y 未恢復；下一次預充重新拉高。虛線只表示 Y 的邏輯預期。";
 return {viewBox:"0 0 "+w+" "+h,aria,body,svg:'<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="0 0 '+w+' '+h+'" aria-label="'+aria+'">'+body+'</svg>'};
}
