import {compileModules} from './hierarchy-core.mjs?v=u7-netlist-1';
import {probeAliases} from './hierarchy-topology.mjs';
import {kinds as labels} from './project.mjs?v=u7-4bit-1';
const scopes={tree:'六列樹',left:'CSA 1',right:'CSA 2',third:'CSA 3',fourth:'CSA 4',final:'CPA'};
const end=x=>x.split('/').at(-1);
export function scopeLabel(path){return path.split('/').map(id=>scopes[id]??(/^col\d+$/.test(id)?'第 '+id.slice(3)+' 欄':id)).join('／');}

export function currentNetlist({modules,values}){
 const compiled=compileModules(modules,'tree'),view=compiled.netlist();
 if(!Array.isArray(values)||values.length!==6||values.some(x=>!Number.isInteger(x)||x<0||x>15))
  throw Error('階層輸入數值不完整。');
 const flags=Object.fromEntries(view.inputs.map(([name],i)=>[name,(values[i>>2]>>(i%4))&1]));
 const logic=compiled.evaluate(flags),nets=new Map(),catalog=new Map();
 const add=(net,source)=>{
  if(nets.has(net))throw Error('階層網表發現重複的驅動端。');
  const obj={net,source,value:logic.netValue(net),loads:[],terminals:[],aliases:[],probePaths:[]};nets.set(net,obj);return obj;
 };
 for(const [key,net] of view.inputs)add(net,{kind:'input',label:key.toUpperCase(),path:net,key});
 for(const gate of view.gates){
  add(gate.id,{kind:gate.op==='ZERO'?'constant':'gate',label:gate.op,path:gate.id});
  gate.pins.forEach((p,i)=>nets.get(p).loads.push({path:gate.id,gate:gate.op,pinIndex:i,pin:labels[gate.op]?.[i]??String(i)}));
 }
 for(const [key,net] of view.outputs)nets.get(net).terminals.push('T'+key.slice(1));
 const aliases=probeAliases(view);
 for(const [tag,net] of aliases)nets.get(net).probePaths.push(tag);
 for(const [scope,ports] of view.scopePorts){
  const local=new Map();
  const addKey=(id,net,label)=>{
   nets.get(net).aliases.push(id);
   if(!local.has(net))local.set(net,{net,labels:[]});
   local.get(net).labels.push(label);
  };
  for(const [k,net] of ports.inputs)addKey(scope+'.'+k,net,'入 '+k);
  for(const [k,net] of ports.outputs)addKey(scope+'.'+k,net,'出 '+k);
  for(const [child,entry] of view.scopePorts)
   if(child.startsWith(scope+'/')&&!child.slice(scope.length+1).includes('/')){
    for(const [k,net] of entry.outputs)addKey(child+'.'+k,net,end(child)+'.'+k);
   }
  for(const n of nets.values()){
   if(n.source.kind!=='input'&&n.net.slice(0,n.net.lastIndexOf('/'))===scope){
    if(!local.has(n.net))local.set(n.net,{net:n.net,labels:[]});
    local.get(n.net).labels.push(end(n.net));
   }
  }
  catalog.set(scope,[...local.values()].map(item=>({...item,labels:[...new Set(item.labels)]})));
 }
 const all=[...nets.values()];
 const gatePath=new Map(view.gates.map(n=>[n.id,n])),scopePath=new Map(view.scopePorts);
 function netAtInput(scope,node,pin){
  const full=scope+'/'+node;
  const module=scopePath.get(full);
  if(module)return module.inputs.find(([key])=>key===pin)?.[1]??null;
  if(!/^(0|[1-9]\d*)$/.test(pin))return null;
  return gatePath.get(full)?.pins[Number(pin)]??null;
 }
 return {nets,catalog,netAtInput,measure:{...compiled.measure,drivenNets:all.length,gateLoads:all.reduce((s,n)=>s+n.loads.length,0),terminals:view.outputs.length},
  output:logic.outputs};
}
