import {timeWindows} from '../scheduler.mjs';

const kinds=['ADD','MUL'];
function occupancy(ops,windows,horizon){
 const diff=Object.fromEntries(kinds.map(k=>[k,new Float64Array(horizon+2)]));
 const loads=Object.fromEntries(kinds.map(k=>[k,Array(horizon).fill(0)]));
 for(const o of ops){
  const w=windows.get(o.id),weight=1/(w.late-w.early+1);
  for(let s=w.early;s<=w.late;s++){diff[o.kind][s]+=weight;diff[o.kind][s+o.duration]-=weight;}
 }
 for(const k of kinds){let n=0;for(let c=1;c<=horizon;c++){n+=diff[k][c];loads[k][c-1]=Math.max(0,n);}}
 return loads;
}

export function compareForce(ops,horizon,id,beat){
 const base=timeWindows(ops,horizon);
 if(ops.some(o=>!kinds.includes(o.kind)))throw Error('找不到對應的運算單元類型。');
 const focus=base.windows.find(o=>o.id===id)??base.windows[0];
 const fixed=Number.isInteger(beat)&&beat>=focus.early&&beat<=focus.late?beat:focus.early;
 const rows=new Map(base.windows.map(o=>[o.id,o]));
 const starts=new Map(),ends=new Map();
 function earliest(n){
  if(!starts.has(n)){const o=rows.get(n);starts.set(n,n===focus.id?fixed:Math.max(o.early,...o.deps.map(d=>earliest(d)+rows.get(d).duration)));}
  return starts.get(n);
 }
 function latest(n){
  if(!ends.has(n)){const o=rows.get(n);ends.set(n,n===focus.id?fixed:Math.min(o.late,...o.next.map(d=>latest(d)-o.duration)));}
  return ends.get(n);
 }
 const after=base.windows.map(o=>{const early=earliest(o.id),late=latest(o.id);return {...o,early,late,slack:late-early};});
 if(after.some(o=>o.slack<0))throw Error('固定這一拍後，無法在期限內完成。');
 const adjusted=new Map(after.map(o=>[o.id,o]));
 const beforeLoad=occupancy(ops,rows,base.horizon),afterLoad=occupancy(ops,adjusted,base.horizon);
 const changes=ops.flatMap(o=>{
  const a=rows.get(o.id),b=adjusted.get(o.id);
  if(a.early===b.early&&a.late===b.late)return [];
  const delta=Array.from({length:base.horizon},(_,i)=>{
   const weight=w=>Math.max(0,Math.min(i+1,w.late)-Math.max(i+2-o.duration,w.early)+1)/(w.late-w.early+1);
   return weight(b)-weight(a);
  });
  const score=delta.reduce((s,v,i)=>s+beforeLoad[o.kind][i]*v,0);
  return [{id:o.id,before:[a.early,a.late],after:[b.early,b.late],score}];
 });
 return {focus:focus.id,beat:fixed,before:base,after:{...base,windows:after},beforeLoad,afterLoad,changes,
  self:changes.find(x=>x.id===focus.id)?.score??0,total:changes.reduce((s,x)=>s+x.score,0)};
}

export function forceLoadSvg(data){
 const w=720,h=324,l=43,r=698,top=69,bottom=281,n=data.before.horizon;
 const cap=Math.max(1,Math.ceil(Math.max(...Object.values(data.beforeLoad).flat(),...Object.values(data.afterLoad).flat())));
 const X=i=>l+(r-l)*(n===1?.5:i/(n-1)),Y=v=>bottom-(bottom-top)*v/cap;
 const names={ADD:'加減／比較',MUL:'乘法'},colors={ADD:'#5c4f9c',MUL:'#176e58'};
 const text=(s,x,y,attributes='')=>'<text x="'+x+'" y="'+y+'" '+attributes+'>'+s+'</text>';
 const limit=Math.min(cap,5);
 const grid=Array.from({length:limit+1},(_,i)=>{const v=i*cap/limit,y=Y(v);return '<path d="M'+l+' '+y+'H'+r+'" stroke="#d8e3dc"/>'+text(Number(v.toFixed(2)),l-7,y+4,'text-anchor="end" font-size="11"');}).join('');
 const ticks=Array.from({length:n},(_,i)=>i).filter(i=>i===0||i===n-1||i%Math.ceil(n/10)===0).map(i=>text(i+1,X(i),302,'text-anchor="middle" font-size="11"')).join('');
 const lines=kinds.flatMap(k=>[true,false].map(before=>{
  const v=(before?data.beforeLoad:data.afterLoad)[k], dash=before?' stroke-dasharray="6 4"':'';
  return '<g stroke="'+colors[k]+'"><polyline points="'+v.map((x,i)=>X(i)+','+Y(x)).join(' ')+'" fill="none" stroke-width="'+(before?1.6:2.6)+'"'+dash+'/>'+
    v.map((x,i)=>'<circle cx="'+X(i)+'" cy="'+Y(x)+'" r="'+(n<=32?2.9:1.5)+'" fill="'+(before?'white':colors[k])+'"><title>'+names[k]+'・第 '+(i+1)+' 拍・固定'+(before?'前':'後')+' '+x.toFixed(3)+'</title></circle>').join('')+'</g>';
 })).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="固定前後每拍的估計資源負載" fill="#203940" font-family="system-ui,sans-serif"><rect width="100%" height="100%" fill="#fffdf7"/>'+
  text('每拍估計資源負載（虛線：固定前，實線：固定後）',w/2,25,'text-anchor="middle" font-weight="650"')+
  text('加減／比較',l,49,'fill="'+colors.ADD+'" font-size="13"')+text('乘法',l+100,49,'fill="'+colors.MUL+'" font-size="13"')+grid+lines+ticks+text('拍次',r,321,'text-anchor="end" font-size="11"')+'</svg>';
}
