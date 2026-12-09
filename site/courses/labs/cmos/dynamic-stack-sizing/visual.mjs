import {indices, V, metrics, end} from './model.mjs';
const ink='#213f44', soft='#d3e1df';
function txt(x,y,a,anchor='start',size=13,fill=ink){return '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" fill="'+fill+'">'+a+'</text>'}
function p(d,color=ink,w=2){return '<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="none" stroke-linejoin="round"/>'}
function c(x,y,r=3,fill=ink){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+ink+'"/>'}
function svg(w,h,title,s){return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" font-family="system-ui,sans-serif"><title>'+title+'</title><rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="12" fill="#f7fbfa" stroke="'+soft+'"/>'+s+'</svg>'}
const ground=(x,y)=>p('M'+(x-10)+' '+y+'h20m-17 5h14m-11 5h8');
export function renderTopology(a,g){
 const find=(d,k)=>d.split('\n').find(l=>l.startsWith(k+' '))?.split(' ');
 const check=(d,k,n)=>{const t=find(d,k);if(!t||n.some((e,i)=>t[i+1]!==e))throw Error(k+' 的端點不符');return t};
 for(const d of [a,g]){
  check(d,'VSUP',['VDD','0']);check(d,'VCK',['CK','0']);
  check(d,'MPPRE',['X','CK','VDD','VDD','PDEV']);check(d,'MPO',['Y','X','VDD','VDD','PDEV']);check(d,'MNO',['Y','X','0','0','NDEV']);
  indices.forEach(i=>check(d,'MN'+i,[i===6?'X':'N'+i,i===0?'CK':'I'+i,i===0?'0':'N'+(i-1),'0','NDEV']));
 }
 let s=txt(19,25,'七顆串聯 NMOS 的動態電路','start',16)+txt(19,47,'右欄：示範 W（μm）', 'start',12);
 s+=p('M142 68h28M156 68V88h-7M156 120v24h95')+txt(175,71,'VDD')+p('M156 120h-7M149 85v39M137 91v26M87 104h46')+c(135,104,3,'white')+txt(80,108,'CK','end',13,'#8a491d')+txt(167,106,'預充電 PMOS');
 s+=c(156,144)+txt(167,137,'X')+p('M251 130v28l28-14z')+c(283,144,4,'white')+p('M287 144h39')+txt(334,149,'Y')+txt(250,122,'反相器');
 s+=txt(261,176,'A','middle')+txt(317,176,'G','middle')+p('M222 182h122',soft,1);
 indices.forEach((i,j)=>{
  const y=189+j*43, top=j===0?144:y-22, bottom=y+21;
  s+=p('M156 '+top+'V'+(y-9)+'h-8M156 '+bottom+'V'+(y+9)+'h-8M148 '+(y-12)+'v24M137 '+(y-8)+'v16M87 '+y+'h50')+txt(80,y+4,i===0?'CK':'I'+i,'end',13,i===0?'#8a491d':ink)+txt(167,y+4,'MN'+i);
  for(const [d,x] of [[a,261],[g,317]]){const w=find(d,'MN'+i).find(s=>s.startsWith('W=')).slice(2,-1);s+=txt(x,y+4,w,'middle',12)}
 });
 s+=ground(156,468)+txt(179,479,'GND')+txt(20,500,'兩個 CK 都接同一時脈；負載與體端未畫。','start',12);
 return svg(365,516,'動態下拉堆疊、兩組寬度與同一時脈',s);
}
const palette=['#284f75','#a54e21','#69429b'];
export function renderWave(waves){
 const lo=1.85,hi=2.85,x0=54,x1=456,pos=t=>x0+(t-lo)/(hi-lo)*(x1-x0);
 let s=txt(18,25,'同一個時脈下，比較 X、Y','start',16)+txt(18,44,'各列電壓 0–1.8 V｜聚焦評估起點','start',12);
 ['A','G','G：I3 保持低'].forEach((v,i)=>{const x=[62,147,234][i];s+=p('M'+x+' 64h17',palette[i],2.5)+txt(x+21,68,v)});
 const rows=[['CK',87],['X',174],['Y',261]];
 rows.forEach(([key,y])=>{
  s+=txt(44,y+32,key,'end')+p('M'+x0+' '+y+'H'+x1+'M'+x0+' '+(y+30)+'H'+x1+'M'+x0+' '+(y+60)+'H'+x1,soft,1);
  waves.forEach((w,j)=>{
   if(key==='CK'&&j!==0)return;
   const a=[];const v=w.v[key];w.t.forEach((t,i)=>{t*=1e9;if(t<lo||t>hi)return;a.push((a.length?'L':'M')+pos(t).toFixed(2)+' '+(y+60-Math.min(V,Math.max(0,v[i]))/V*60).toFixed(2))});
   s+=p(a.join(''),key==='CK'?ink:palette[j],2);
   const m=metrics(w); const z=key==='CK'?m.ck:key==='Y'?m.y:null;
   if(z!==null)s+=c(pos(z),y+30,3.1,key==='CK'?ink:palette[j]);
  });
 });
 for(const t of [1.9,2.1,2.3,2.5,2.7,2.8])s+=txt(pos(t),345,t.toFixed(1),'middle',11);
 s+=txt(452,365,'時間（ns）','end',11)+txt(20,365,'圓點：上升穿越 0.90 V','start',11);
 return svg(474,381,'A、G、缺一路的 CK、X 和 Y 模擬波形',s);
}
