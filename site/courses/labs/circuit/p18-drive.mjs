import {compileMos,readMos,atMos} from './mos-transient.mjs';
import {runDeck} from '../cmos/spice-session.mjs';
export const sourceRows=[
 ['vdd','p','s2','s1b'],['a','p','s2b','s1'],['a','n','s2','s1b'],['b','p','s2','s1'],['b','n','s2b','s1b'],['0','n','s2','s1'],
];
export function classify(endpoints,levels){
 const driven=[...new Set(endpoints)], states=new Set(driven.map(k=>levels[k]));
 if([...states].some(v=>v!==0&&v!==1))throw Error('Invalid drive level');
 return {driven,kind:!states.size?'floating':states.size===2?'conflict':'valid'};
}
export function build({s1=0,s2=1,a=1,b=0}={}){
 for(const v of [s1,s2,a,b])if(v!==0&&v!==1)throw Error('Only binary inputs are supported');
 const levels={vdd:1,a,b,s1,s2,s1b:1-s1,s2b:1-s2,0:0};
 const ch=(i,k,d,g,s)=>({id:'m'+i,kind:'mos',d,g,s,b:k==='p'?'vdd':'0',model:k==='p'?'PDEV':'NDEV',w:k==='p'?2:1,l:.18});
 const rows=sourceRows.map(([driver,k,g1,g2],i)=>({driver,k,devices:[ch(i+'a',k,'mid'+i,g1,driver),ch(i+'b',k,'f',g2,'mid'+i)]}));
 const dc=(p,v)=>({id:p==='vdd'?'vdd':'v'+p,kind:'dc',p,n:'0',v:v*1.8});
 const parts=Object.entries(levels).filter(([k])=>k!=='0').map(([k,v])=>dc(k,v));
 const enabled=rows.map(r=>r.devices.every(m=>levels[m.g]===(r.k==='n'?1:0)));
 parts.push(...rows.flatMap(r=>r.devices),{id:'cl',kind:'cap',p:'f',n:'0',ff:20});
 return {rows,levels,on:enabled,...classify(rows.filter((r,i)=>enabled[i]).map(r=>r.driver),levels), graph:{version:1,title:'A5 p5-18 pass-transistor function',parts,nets:[...new Set(parts.flatMap(q=>q.kind==='mos'?[q.d,q.g,q.s,q.b]:[q.p,q.n]))],probes:[{kind:'voltage',net:'f'}],tran:{step:'10p',stop:'1n',max:'10p'}}};
}
export async function measure(model){
 const deck=compileMos(model.graph);
 const raw=readMos(model.graph,await runDeck(deck));
 return {deck,raw,point:atMos(raw,.8)['v(f)']};
}
const labels={vdd:'VDD',a:'A',b:'B',s1:'S₁',s2:'S₂',s1b:'S₁′',s2b:'S₂′',0:'GND'};
export function figure(m){
 const ink='#183e39', active='#9c3c20';
 const line=(d,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="2.4"/>`;
 const dot=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
 const txt=(x,y,s,others='')=>`<text x="${x}" y="${y}" ${others}>${s}</text>`;
 const head='<svg xmlns="http://www.w3.org/2000/svg" width="650" height="495" viewBox="0 0 650 495" role="img" aria-label="四種來源、六條串聯支路的傳輸電晶體電路" font-family="system-ui,sans-serif" font-size="19" fill="#183e39"><title>傳輸電晶體函數電路</title><rect width="650" height="495" rx="10" fill="#f7faf8"/>';
 const rows=m.rows.map((r,i)=>{
  const y=86+63*i,c=m.on[i]?active:ink;
  return line(`M104 ${y}H196 M244 ${y}H346 M394 ${y}H498`,c)+dot(498,y,c)+([2,4].includes(i)?'':txt(42,y+6,labels[r.driver]))+txt(523,y+6,r.k.toUpperCase()+'MOS'+(m.on[i]?' 開':' 關'),'font-size="15"')+
   r.devices.map((q,j)=>{const x=220+j*150;return line(`M${x-24} ${y}h9v8h30v-8h9 M${x-16} ${y-6}h32 M${x} ${y-(r.k==='p'?15:6)}V${y-22}`,c)+(r.k==='p'?`<circle cx="${x}" cy="${y-10}" r="4" fill="#f7faf8" stroke="${c}" stroke-width="2"/>`:'')+txt(x,y-26,labels[q.g],'text-anchor="middle"');}).join('');
 }).join('');
 const taps=[0,1,2,3,4,5].map(i=>86+63*i);
 return head+txt(20,28,'六條支路匯到 F')+line('M498 86V437 M498 437H566')+dot(498,437,ink)+txt(576,443,'F')+
  // Adjacent P and N rows for A and B share one visible input node.
  [1,3].map(i=>line(`M104 ${taps[i]}V${taps[i+1]}`)+dot(104,taps[i],ink)+dot(104,taps[i+1],ink)).join('')+rows+
  txt(20,474,'′：反相控制。○：PMOS 閘極。開／關表示整條支路。','font-size="15"')+'</svg>';
}
