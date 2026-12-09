export const ids928=["domino-fig928-abc-high","domino-fig928-c-low"];
const keys=["v(clk)","v(w)","v(x)","v(y)","v(z)"];
const names=["φ","W","X","Y","Z"];
const probes=[.8,1.2,1.4,4.8,5.8];
const inks=["#315780","#975821","#1f654f","#9d382f","#59458a"];
const near=(v,w)=>Math.abs(v-w)<.15;
const high=x=>x>1.65,low=x=>x<.15;
export function read928(v,allHigh){
 const read=(key,ns)=>{
  const t=ns*1e-9,i=v.time.findIndex(x=>x>=t);
  if(i<1)throw Error("圖 9.28 缺少所需取樣");
  return v[key][i-1]+(v[key][i]-v[key][i-1])*(t-v.time[i-1])/(v.time[i]-v.time[i-1]);
 };
 const samples=probes.map(ns=>[ns,...keys.map(k=>read(k,ns))]);
 const [,clock,w,x,y,z]=samples[3];
 for(const [i,flag] of [["v(a)",1],["v(b)",1],["v(c)",Number(allHigh)]])
  if(!v[i].every(x=>near(x,1.8*flag)))throw Error("輸入並非預定固定值");
 if(![samples[0],samples[4]].every(([,p,w,x,y,z])=>low(p)&&high(w)&&low(x)&&high(y)&&low(z))||
 !high(clock)||!low(w)||!high(x)||(allHigh?(!low(y)||!high(z)):(!high(y)||!low(z))))
 throw Error("未重現圖 9.28 的預充／評估結果");
 const crossing=(k,up)=>v.time.findIndex((t,i)=>t>=1e-9&&t<5e-9&&i&&((up&&v[k][i-1]<.9&&v[k][i]>=.9)||(!up&&v[k][i-1]>.9&&v[k][i]<=.9)));
 const order=[crossing("v(w)",false),crossing("v(x)",true),crossing("v(y)",false),crossing("v(z)",true)];
 if(order[0]<1||order[1]<=order[0]||(allHigh?(order[2]<=order[1]||order[3]<=order[2]):(order[2]!==-1||order[3]!==-1)))
 throw Error("第一級與第二級的轉換順序不符");
 return {samples,transitions:order.map(i=>i<0?null:v.time[i]*1e9)};
}
export function plot928(v,allHigh){
 const {samples}=read928(v,allHigh), w=654,h=393;
 const x=ns=>77+ns*93,y=(i,v)=>76+i*55-15*v;
 const tx=(x,y,s,a="")=>'<text x="'+x+'" y="'+y+'" '+a+'>'+s+'</text>';
 const mid='text-anchor="middle"';
 const ln=(d,s,a="")=>'<path d="'+d+'" stroke="'+s+'" fill="none" '+a+'/>';
 const grid=Array.from({length:7},(_,i)=>ln('M'+x(i)+' 45V306','#dbe4db')+tx(x(i),326,String(i),mid)).join('');
 const bands=tx(x(.5),40,'預充',mid)+tx(x(3),40,'評估',mid)+tx(x(5.5),40,'再預充',mid);
 const lines=keys.map((key,i)=>tx(25,y(i,.55),names[i],'fill="'+inks[i]+'" font-weight="700"')+
   ln('M'+x(0)+' '+y(i,0)+'H'+x(6),'#c6d0c8')+
   ln(Array.from(v.time,(sec,j)=>(j?'L':'M')+x(sec*1e9).toFixed(2)+' '+y(i,v[key][j]).toFixed(2)).join(''),inks[i],'data-signal="'+names[i]+'" stroke-width="2.4"')).join('');
 const markers=[samples[0],samples[3],samples[4]].map(([ns,...values])=>
   ln('M'+x(ns)+' 48V306','#8e9e95','stroke-dasharray="4 4"')+
   values.map((vv,i)=>'<circle cx="'+x(ns)+'" cy="'+y(i,vv)+'" r="3.4" fill="'+inks[i]+'" data-sample="'+ns+'"/>').join('')).join('');
 const aria='圖 9.28：共用時脈與 W、X、Y、Z；示意 SPICE，非講義量測值。';
 const body='<g font-family="system-ui,sans-serif" font-size="16" fill="#203c36"><rect width="'+w+'" height="'+h+'" fill="#fffdf7"/>'+
   tx(14,21,'Fig. 9.28 · A＝B＝1，C＝'+(allHigh?'1':'0'),'font-weight="700"')+tx(640,21,'各列電壓範圍 0–1.8 V','text-anchor="end" font-size="13"')+
   grid+bands+lines+markers+tx(646,342,'時間（ns）','text-anchor="end"')+
   tx(14,366,'W、Y：動態節點　X、Z：反相器輸出　● 取樣 .8／4.8／5.8 ns','font-size="14"')+
   tx(14,385,'曲線為示意 SPICE 結果；講義只有定性波形，未指定時刻或電壓。','font-size="13"')+'</g>';
 return {viewBox:'0 0 '+w+' '+h,aria,body,svg:'<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="0 0 '+w+' '+h+'" aria-label="'+aria+'">'+body+'</svg>'};
}
