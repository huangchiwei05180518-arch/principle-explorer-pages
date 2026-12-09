import {validate,kinds} from './project.mjs?v=u7-4bit-1';
import {cols,rows,key,point,legalSteps} from '../../../vlsi-design/placement-editor/model.mjs';
export {cols,rows,key,point};
const index=c=>key(c.x,c.y);
const edge=(a,b)=>a<b?a+'-'+b:b+'-'+a;
const lane=(j,count)=>Math.min(rows-1,Math.floor((j+.5)*rows/count));
export function makeCAD(p){
 const {sorted,ins,outs}=validate(p,true);
 if(ins.length>rows||outs.length>rows)throw Error('教學格點左右各至多 6 個端點。');
 const depth=new Map();
 sorted.forEach(n=>depth.set(n.id,n.type==='INPUT'?0:Math.max(0,...n.pins.map(id=>depth.get(id)))+1));
 const inn=sorted.filter(n=>!['INPUT','OUTPUT'].includes(n.type)), max=Math.max(1,...inn.map(n=>depth.get(n.id))), cells=[];
 for(const [group,x] of [[ins,0],[outs,cols-1]])cells.push(...group.map((n,j)=>({id:n.id,name:n.name,type:n.type,x,y:lane(j,group.length),fixed:true})));
 for(const n of inn){
  const peers=inn.filter(k=>depth.get(k.id)===depth.get(n.id));
  cells.push({id:n.id,name:n.name,type:n.type,x:1+Math.floor((depth.get(n.id)-1)*(cols-3)/Math.max(1,max-1)),y:lane(peers.indexOf(n),peers.length),fixed:false});
 }
 const nets=sorted.filter(n=>n.type!=='OUTPUT').map(n=>({id:n.id,driver:{component:n.id,port:'out'},sinks:sorted.flatMap(t=>t.pins.flatMap((from,j)=>from===n.id?[{component:t.id,port:j,label:kinds[t.type][j]}]:[]))})).filter(n=>n.sinks.length);
 return {cells,nets,projectTitle:p.title};
}
export function placementMetrics(cells,nets,blocked){
 const byId=new Map(cells.map(c=>[c.id,c])),points=cells.map(index);
 return {overlap:points.reduce((sum,k,i)=>sum+points.slice(0,i).filter(v=>v===k).length,0),forbidden:points.filter(i=>blocked.has(i)).length,hpwl:nets.reduce((sum,n)=>{const c=[n.driver,...n.sinks].map(k=>byId.get(k.component)),xs=c.map(k=>k.x),ys=c.map(k=>k.y);return sum+Math.max(...xs)-Math.min(...xs)+Math.max(...ys)-Math.min(...ys);},0)};
}
function branch(source,target,blocked,usage,tree,capacity){
 const count=cols*rows,cost=Array(count).fill(Infinity),prev=Array(count).fill(-1),todo=new Set(Array.from({length:count},(_,i)=>i).filter(i=>!blocked.has(i)));
 for(const s of source)if(todo.has(s))cost[s]=0;
 while(todo.size){
  let at=-1;for(const k of todo)if(at<0||cost[k]<cost[at])at=k;
  if(!Number.isFinite(cost[at]))return [];
  todo.delete(at);
  if(at===target){const path=[];for(let k=at;k>=0;k=prev[k])path.push(k);return path.reverse();}
  const p=point(at);
  for(const [x,y] of [[p.x-1,p.y],[p.x+1,p.y],[p.x,p.y-1],[p.x,p.y+1]]){
   if(x<0||x>=cols||y<0||y>=rows)continue;
   const k=key(x,y),slot=edge(at,k);if(!todo.has(k))continue;
   const add=tree.has(slot)?0:(usage.get(slot)||0)>=capacity?7:1;
   if(cost[at]+add<cost[k]){cost[k]=cost[at]+add;prev[k]=at;}
  }
 }
 return [];
}
export function runCAD(p,{blocked=new Set(),capacity=1,overrides={}}={}){
 if(![1,2,3].includes(capacity))throw Error('容量須為 1–3。');
 const {cells,nets,projectTitle}=makeCAD(p);
 const old=cells.map(c=>{
  const q=Object.hasOwn(overrides,c.id)?overrides[c.id]:null;if(!q||c.fixed)return {...c};
  if(!Number.isInteger(q.x)||q.x<0||q.x>=cols||!Number.isInteger(q.y)||q.y<0||q.y>=rows)throw Error('元件必須在網格內。');
  return {...c,x:q.x,y:q.y};
 });
 if(old.some(c=>c.fixed&&blocked.has(index(c))))throw Error('固定 I/O 不能被障礙覆蓋。');
 const steps=legalSteps(old,blocked);if(!steps)throw Error('格點不足，無法合法化。');
 const placed=steps.at(-1)?.cells??old,byId=new Map(placed.map(c=>[c.id,index(c)])),usage=new Map();
 const routes=nets.map(n=>{
  const start=byId.get(n.driver.component),points=new Set([start]),own=new Set();
  const allowed=new Set([start,...n.sinks.map(k=>byId.get(k.component))]);
  const deny=new Set([...blocked,...[...byId.values()].filter(k=>!allowed.has(k))]);
  const branches=n.sinks.map(sink=>{
   const end=byId.get(sink.component),path=branch(points,end,deny,usage,own,capacity);
   for(const k of path)points.add(k);
   for(let j=1;j<path.length;j++){const slot=edge(path[j-1],path[j]);if(own.has(slot))continue;own.add(slot);usage.set(slot,(usage.get(slot)||0)+1);}
   return {sink,path,routed:path.length!==0};
  });
  return {...n,branches,wirelength:own.size};
 });
 const overflow=[...usage].filter(([,n])=>n>capacity).map(([id,count])=>({id,count,excess:count-capacity}));
 return {version:1,model:'educational-grid',projectTitle,cols,rows,capacity,blocked:[...blocked].sort((a,b)=>a-b),
  initial:old,placed,moves:steps.map(({id,old,dist,cells})=>({id,from:old,to:cells.find(c=>c.id===id),distance:dist})),
  before:placementMetrics(old,nets,blocked),after:placementMetrics(placed,nets,blocked),routes,overflow,
  unrouted:routes.reduce((s,r)=>s+r.branches.filter(b=>!b.routed).length,0),wirelength:routes.reduce((s,r)=>s+r.wirelength,0)};
}
