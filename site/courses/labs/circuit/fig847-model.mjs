import {cplMeasure} from './cpl19-model.mjs';
export const measureFig847=cplMeasure;
export const types=['static','pseudo','tg'];
const pd=[
 ['ns','n','yb','s','nleft'], ['na','n','nleft','a','0'],
 ['nsb','n','yb','sb','nright'], ['nb','n','nright','b','0']
];
const models={
 static:[
  ['pa','p','pleft','a','vdd'], ['psb','p','yb','sb','pleft'],
  ['pb','p','pright','b','vdd'], ['ps','p','yb','s','pright'], ...pd],
 pseudo:[['pp','p','yb','0','vdd',.30], ...pd],
 tg:[
  ['tna','n','x','s','a'], ['tpa','p','x','sb','a'],
  ['tnb','n','x','sb','b'], ['tpb','p','x','s','b'],
  ['yn','n','yb','x','0'], ['yp','p','yb','x','vdd']]
};
const asMos=([id,type,d,g,s,w])=>({id:'m'+id,kind:'mos',model:type==='n'?'NDEV':'PDEV',b:type==='n'?'0':'vdd',d,g,s,w:w??(type==='n'?1:2),l:.18});
export function projectFig847(kind='static',a=1,b=0,s=1){
 if(!types.includes(kind)||![a,b,s].every(bit=>bit===0||bit===1)) throw Error('Fig.8.47 expects a known circuit and three stable bits');
 const parts=[
  ...Object.entries({vdd:1,a,b,s,sb:1-s}).map(([p,v])=>({id:p==='vdd'?p:'v'+p,p,n:'0',kind:'dc',v:1.8*v})),
  ...models[kind].map(asMos),{id:'cyb',kind:'cap',p:'yb',n:'0',ff:20}];
 const nets=[...new Set(parts.flatMap(q=>q.kind==='mos'?[q.d,q.g,q.s,q.b]:[q.p,q.n]))];
 return {version:1,title:'A5 p5-21 Fig8.47 '+kind,parts,nets,probes:[
  {kind:'voltage',net:'yb'},...(kind==='tg'?[{kind:'voltage',net:'x'}]:[]),
  {kind:'sourceCurrent',source:'vdd'}],tran:{step:'10p',stop:'1n',max:'10p'}};
}
const theme={bg:'#f7faf8',ink:'#244f45',active:'#943e1b'};
const line=(d,c=theme.ink,w=2.2)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const txt=(x,y,s,other='')=>`<text x="${x}" y="${y}" ${other}>${s}</text>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.3" fill="${theme.ink}"/>`;
const labels={a:'A',b:'B',s:'S',sb:'S′',x:'X',yb:'Ȳ','0':'GND'};
export function svgFig847(p){
 const kind=p.title.split(' ').at(-1), expect=models[kind]?.map(asMos);
 const got=p.parts.filter(q=>q.kind==='mos');
 if(got.length!==expect?.length||got.some((q,i)=>['id','d','g','s','b','model'].some(k=>q[k]!==expect[i][k]))) throw Error('Original Fig.8.47 layout requires exact pin topology. An edited graph needs generic renderer.');
 const part=Object.fromEntries(p.parts.map(q=>[q.id,q]));
 const v=Object.fromEntries(p.parts.filter(q=>q.kind==='dc').map(q=>[q.p,q.v]));
 const box=(id,x,y,flip=false)=>{
  const q=part[id], pm=q.model==='PDEV', side=flip?-1:1;
  const gateV=q.g==='0'?0:v[q.g];
  const open=pm?gateV===0:gateV===1.8;
  const c=open?theme.active:theme.ink,w=open?3.1:2.1;
  const bx=x-12*side, lx=x-25*side;
  const lead=pm?line(`M${lx} ${y}H${bx-4*side}`,c,w)+`<circle cx="${bx}" cy="${y}" r="4" fill="${theme.bg}" stroke="${c}" stroke-width="2"/>`:line(`M${lx} ${y}H${x-7*side}`,c,w);
  return line(`M${x} ${y-24}v12h${8*side}v24h${-8*side}v12 M${x-7*side} ${y-12}v24`,c,w)+lead+
   txt(lx-5*side,y+5,labels[q.g],flip?'font-size="15"':'font-size="15" text-anchor="end"');
 };
 const branch=(x,upper,lower,top)=>
   line(`M${x} ${top}v11 M${x} ${top+59}v10 M${x} ${top+117}v11`)+box(upper,x,top+35)+box(lower,x,top+93);
 const gate=kind==='tg'?(()=>{
   const tg=(x, input, n, p)=>txt(x,64,input,'text-anchor="middle" font-weight="700"')+
    line(`M${x} 71v8 M${x-30} 79h60 M${x-30} 79v13 M${x+30} 79v13 M${x-30} 140v14 M${x+30} 140v14 M${x-30} 154h60 M${x} 154v30`)+
    box(n,x-30,116)+box(p,x+30,116,true)+dot(x,79)+dot(x,154)+dot(x,184);
   return tg(136,'A','mtna','mtpa')+tg(380,'B','mtnb','mtpb')+
    line('M136 184H380 M258 184v22 M237 206h42l-21 34z M258 249v26')+dot(258,184)+
    '<circle cx="258" cy="244.5" r="4.5" stroke="#244f45" fill="#f7faf8" stroke-width="2"/>'+
    txt(271,200,'X')+txt(269,277,'Ȳ','font-weight="700"')+txt(258,305,'同一顆 CMOS 反相器','text-anchor="middle" font-size="16"');
 })():(
   txt(246,60,'VDD','font-weight="700" text-anchor="middle"')+
   (kind==='static'?line('M128 71H365')+branch(128,'mpa','mpsb',71)+branch(365,'mpb','mps',71):
    line('M246 71v48 M246 167v32')+box('mpp',246,143))+
   line('M128 199H410')+dot(128,199)+dot(365,199)+(kind==='pseudo'?dot(246,199):'')+txt(420,205,'Ȳ','font-weight="700"')+
   branch(128,'mns','mna',199)+branch(365,'mnsb','mnb',199)+
   line('M128 327H365 M246 327v11 M234 338H258 M238 343H254 M242 348H250')+dot(246,327)
 );
 const names={static:'靜態 CMOS',pseudo:'偽 NMOS',tg:'CMOS 傳輸閘'};
 return `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="385" viewBox="0 0 500 385" role="img" aria-label="${names[kind]}二選一多工器，最終輸出為反相" font-family="system-ui,sans-serif" font-size="18" fill="${theme.ink}"><rect width="500" height="385" rx="8" fill="${theme.bg}"/>`+
  txt(20,27,'圖 8.47｜'+names[kind],'font-weight="700"')+gate+
  txt(20,374,'棕色：閘極啟用，不表示整條串聯支路都導通。','font-size="14"')+'</svg>';
}
