export function orderDeck(base,last,gamma){
 if(!['A','D'].includes(last)||![.45,0].includes(gamma))throw Error('實驗參數不符');
 return base.replace(/^V([ABCD]) [ABCD] 0 PWL\([^\r\n]*\)$/gm,(_,k)=>k===last
  ?'V'+k+' '+k+' 0 PWL(0 0 4n 0 4.08n 1.8 6n 1.8)'
  :'V'+k+' '+k+' 0 PWL(0 0 2n 0 2.08n 1.8 6n 1.8)')
 .replace('GAMMA=0.45','GAMMA='+gamma);
}
export function series(result,key){
 const v=result.data.find(x=>x.name.toLowerCase()===key)?.values;
 if(!v?.length)throw Error('缺少資料 '+key);
 return v;
}
export function orderResult(result){
 const t=series(result,'time'), names=['out','x1','x2','x3'], ys=Object.fromEntries(names.map(k=>[k,series(result,'v('+k+')')]));
 const q=t.findIndex(s=>s>=3.9e-9);
 if(q<0)throw Error('缺少最後一腳前取樣');
 const crossing=t.findIndex((s,i)=>i>0&&s>4e-9&&ys.out[i-1]>=.9&&ys.out[i]<.9);
 if(crossing<0)throw Error('缺少 OUT 下降交越');
 const j=crossing,u=ys.out[j-1],v=ys.out[j],fall=(t[j-1]+(t[j]-t[j-1])*(u-.9)/(u-v))*1e9;
 return {t,ys,fall,before:names.map(k=>ys[k][q])};
}
export function bodyResult(result){
 const x=series(result,'v(s)'), g=series(result,'v(g)'), d=series(result,'v(d)'), i=series(result,'i(vds)');
 const y=Array.from(i,v=>Math.abs(v)*1e6), rg=Array.from(g,(v,j)=>v-x[j]), rd=Array.from(d,(v,j)=>v-x[j]);
 if(![...rg,...rd].every(v=>Math.abs(v-1.2)<1e-7))throw Error('未固定差動偏壓');
 return {x,y,rg,rd};
}
const svg=(w,h,label,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" font-family="system-ui,sans-serif"><title>'+label+'</title><rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="9" fill="#f7fbfa" stroke="#bdcfcf"/>'+body+'</svg>';
const path=(d,stroke='#155956',wi=2)=>'<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+wi+'" fill="none" stroke-linejoin="round"/>';
const text=(x,y,label,place='start',size=13)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="'+place+'" fill="#243b42">'+label+'</text>';
const points=(arr,y,xMap,yMap)=>Array.from(arr,(k,i)=>(i?'L':'M')+xMap(k).toFixed(2)+' '+yMap(y[i]).toFixed(2)).join('');
export function renderOrder(r,last,gamma){
 const label='晚到：'+last+'，γ = '+gamma;
 const names=['out','x1','x2','x3'], t=Array.from(r.t,x=>x*1e9);
 const xm=x=>55+46*x;
 let b=text(15,23,label,'start',16)+text(15,43,'各列 0–1.8 V；棕線標最後輸入約 4 ns。','start',12);
 for(let n=0;n<7;n++){
  let x=xm(n); b+=path('M'+x+' 52V271',n===4?'#9d512f':'#d6e4e2',n===4?1.7:1)+text(x,295,n,'middle');
 }
 b+=text(337,295,'ns');
 for(let j=0;j<4;j++){
  const k=names[j], top=54+j*52,y=v=>top+37-v*37/1.8;
  b+=text(46,top+23,k.toUpperCase(),'end')+path('M55 '+y(0)+'H331','#bfd3cf',1)+path(points(t,r.ys[k],xm,y),j===0?'#60498a':'#246762',2.1);
 }
 return svg(360,308,label,b);
}
export function renderBody(r){
 const xm=x=>57+260*x/.7, ym=y=>220-y*170/200;
 let b=text(15,23,'固定 VGS 與 VDS，改變 VSB','start',16)+text(57,43,'汲極電流（µA）');
 for(const v of [0,50,100,150,200]){let y=ym(v);b+=path('M57 '+y+'H317','#cadbd8',1)+text(50,y+4,v,'end');}
 for(const v of [0,.2,.4,.6,.7]){let x=xm(v);b+=path('M'+x+' 50V220','#d6e4e2',1)+text(x,240,v,'middle');}
 b+=text(314,260,'VSB（V）','end')+path(points(r.x,r.y,xm,ym),'#155956',2.6);
 return svg(360,276,'單顆 NMOS 固定偏壓的體效應對照',b);
}
export const orderCsv=r=>[['time_s','OUT_V','X1_V','X2_V','X3_V'],...Array.from(r.t,(x,i)=>[x,r.ys.out[i],r.ys.x1[i],r.ys.x2[i],r.ys.x3[i]])].map(a=>a.join(',')).join('\n')+'\n';
export const bodyCsv=r=>[['VSB_V','VGS_V','VDS_V','ID_uA'],...Array.from(r.x,(x,i)=>[x,r.rg[i],r.rd[i],r.y[i]])].map(a=>a.join(',')).join('\n')+'\n';
