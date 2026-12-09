import {timeWindows} from '../scheduler.mjs';
const kinds=['ADD','MUL'];
const capsForMax=4;
// Small exact 0/1 start-variable search, bounded in browser; no external optimizer.
export function checkDeadline(ops,deadline,capacities,{nodeLimit=175000}={}){
 const base=timeWindows(ops),minimum=base.minimum;
 if(!Number.isInteger(deadline)||deadline<1||deadline>256)throw Error('完成期限請填 1 到 256 拍。');
 if(kinds.some(k=>!Number.isInteger(capacities[k])||capacities[k]<0||capacities[k]>capsForMax)||
    ops.some(o=>!kinds.includes(o.kind)))throw Error('每類資源須為 0 到 4 顆。');
 const empty={deadline,minimum,capacities,assigned:null,occupancy:null,choices:[],visited:0};
 if(deadline<minimum)return {...empty,status:'infeasible',reason:'只看相依關係，最少也要 '+minimum+' 拍。'};
 const windows=timeWindows(ops,deadline).windows;
 const byId=new Map(ops.map(o=>[o.id,o])),selected=new Map(),order=windows.map(x=>({...x,kind:byId.get(x.id).kind})).sort((a,b)=>a.early-b.early);
 const occupancy=Object.fromEntries(kinds.map(k=>[k,Array(deadline).fill(0)]));
 const output={...empty,choices:windows};
 for(const k of kinds){
  const sum=ops.filter(x=>x.kind===k).reduce((n,o)=>n+o.duration,0);
  if(sum>deadline*capacities[k])return {...output,status:'infeasible',reason:(k==='ADD'?'加減／比較':'乘法')+'需要 '+sum+' 個單元拍，可用 '+deadline*capacities[k]+' 個。'};
 }
 let visited=0,limited=false;
 function visit(i){
  if(i===order.length)return true;
  if(++visited>nodeLimit){limited=true;return false;}
  const o=order[i],res=occupancy[o.kind];
  const first=Math.max(o.early,...o.deps.map(p=>selected.get(p)+byId.get(p).duration));
  for(let beat=first;beat<=o.late;beat++){
   let okay=true;
   for(let k=beat-1;k<beat+o.duration-1;k++)if(res[k]>=capacities[o.kind]){okay=false;break;}
   if(!okay)continue;
   selected.set(o.id,beat);
   for(let k=beat-1;k<beat+o.duration-1;k++)res[k]++;
   if(visit(i+1))return true;
   for(let k=beat-1;k<beat+o.duration-1;k++)res[k]--;
   selected.delete(o.id);
   if(limited)break;
  }
  return false;
 }
 if(visit(0))return {...output,visited,status:'feasible',reason:'找到一組同時滿足依賴、期限和資源上限的排法。',assigned:Object.fromEntries(selected),occupancy};
 return {...output,visited,status:limited?'unknown':'infeasible',reason:limited?'已到本機搜尋上限，不能判定不可行。可縮小案例或放寬條件再試。':'所有符合時窗的安排都檢查過，沒有排法同時滿足這些限制。'};
}
export function feasibilitySvg(info,selected){
 const choice=info.choices.find(x=>x.id===selected);
 const b=choice?Array.from({length:choice.late-choice.early+1},(_,i)=>choice.early+i):[];
 const rows=[...Array.from({length:Math.ceil(b.length/16)},(_,i)=>b.slice(i*16,i*16+16)),[],...Array.from({length:Math.ceil(info.deadline/16)},(_,i)=>Array.from({length:Math.min(16,info.deadline-i*16)},(_,j)=>i*16+j+1))];
 const h=148+rows.length*48,w=850;
 const escape=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const t=(x,y,body,attr='')=>'<text x="'+x+'" y="'+y+'" '+attr+'>'+escape(body)+'</text>';
 let body=t(20,29,'0/1 開始變數與每拍資源數','font-weight="700" font-size="18"')+
   t(20,56,choice?choice.id+' 的開始拍候選；1＝本解選用，—＝尚無排法':'期限短於依賴下界，沒有可用時窗')+
   t(20,80,'期限 '+info.deadline+' 拍；加減／比較上限 '+info.capacities.ADD+'，乘法上限 '+info.capacities.MUL+'。');
 let counts=false;
 rows.forEach((row,i)=>{const y=108+i*48;if(!row.length){counts=true;body+=t(20,y,'每拍使用數（加減／比較，乘法）','font-weight="700"');return;}
  row.forEach((beat,j)=>{
   const v=counts?(info.occupancy?info.occupancy.ADD[beat-1]+' / '+info.occupancy.MUL[beat-1]:'—'):(info.assigned?Number(info.assigned[selected]===beat):'—');
   body+=t(43+j*48,y,'t'+beat,'fill="#436156" text-anchor="middle"')+t(43+j*48,y+19,v,'text-anchor="middle" font-weight="600"');
  });
 });
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="開始變數與每拍資源數" font-family="system-ui,sans-serif" font-size="14" fill="#203940"><rect width="'+w+'" height="'+h+'" fill="#fffdf7"/>'+body+'</svg>';
}
