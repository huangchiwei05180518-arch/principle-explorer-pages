// Pure combinational module candidate. No change to the flat workbench schema.
const arity = Object.freeze({ZERO:0,NOT:1,BUF:1,AND:2,OR:2,XOR:2,MUX:3});
const fn={ZERO:()=>0,NOT:a=>1-a,BUF:a=>a,AND:(a,b)=>a&b,OR:(a,b)=>a|b,XOR:(a,b)=>a^b,MUX:(a,b,s)=>s?b:a};
const ID=/^[a-z][a-z0-9_]{0,31}$/;
const isId=x=>typeof x==='string'&&ID.test(x)&&!Object.hasOwn(Object.prototype,x);
const rec=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&[null,Object.prototype].includes(Object.getPrototypeOf(x));
const limits=Object.freeze({types:16,localNodes:48,localPorts:24,depth:5,totalInstances:48,totalGates:192,totalInputs:24});
const fail=(scope,msg)=>{throw Error(scope+'：'+msg);};
function keysIn(x, expected){
 return rec(x)&&Object.keys(x).length===expected.length&&expected.every(k=>Object.hasOwn(x,k));
}
export function compileModules(modules,root,{teachingMultiplexer=false}={}) {
 const allowed=teachingMultiplexer?{...arity,AND3:3,OR4:4}:arity;
 const evaluateGate=teachingMultiplexer?{...fn,AND3:(a,b,c)=>a&b&c,OR4:(a,b,c,d)=>a|b|c|d}:fn;
 if(!rec(modules)||!isId(root)||!Object.hasOwn(modules,root))fail('專案','缺少根模組');
 const entries=Object.entries(modules);
 if(entries.length>limits.types)fail('專案','模組種類超過 '+limits.types);
 for(const [type,m] of entries){
  if(!isId(type)||!rec(m)||!Array.isArray(m.inputs)||!Array.isArray(m.nodes)||!rec(m.outputs))fail(type,'模組資料格式錯誤');
  const outputIds=Object.keys(m.outputs);
  if(m.inputs.length>limits.localPorts||outputIds.length>limits.localPorts||m.nodes.length>limits.localNodes)fail(type,'超過模組的區域接腳或元件上限');
  const names=[...m.inputs,...m.nodes.map(n=>n?.id)];
  if(!names.every(isId)||new Set(names).size!==names.length||!outputIds.every(isId))fail(type,'重複或不合法的區域名稱');
  if(!outputIds.length)fail(type,'沒有輸出接腳');
  for(const n of m.nodes){
   if(!rec(n))fail(type,'元件格式錯誤');
   if(n.module!==undefined){
    if(!isId(n.module)||!Object.hasOwn(modules,n.module))fail(type,'找不到子模組 '+n.module);
   }else if(!Object.hasOwn(allowed,n.op)||!Array.isArray(n.pins)||n.pins.length!==allowed[n.op])fail(type,'閘類型或接腳數不合法');
  }
 }
 const active=new Set(), checkedDepth=new Map();
 function measureDepth(type){
  if(active.has(type))fail(type,'不支援遞迴模組');
  if(checkedDepth.has(type))return checkedDepth.get(type);
  active.add(type);
  const d=1+Math.max(0,...modules[type].nodes.filter(n=>n.module!==undefined).map(n=>measureDepth(n.module)));
  active.delete(type);checkedDepth.set(type,d);
  if(d>limits.depth)fail(type,'模組深度超過 '+limits.depth);
  return d;
 }
 for(const k of Object.keys(modules))measureDepth(k);
 // Validate each local graph, including currently unused module definitions.
 const validation=new Map();
 for(const [type,m] of entries){
  const refs=new Map(m.inputs.map(k=>[k,null]));
  const dependencies=new Map();
  for(const n of m.nodes){
   let pins=n.pins;
   if(n.module!==undefined){
    const child=modules[n.module];
    if(!keysIn(n.bind,child.inputs))fail(type+'/'+n.id,'子模組輸入接腳不完整或多接');
    for(const k of Object.keys(child.outputs))refs.set(n.id+'.'+k,n.id);
    pins=Object.values(n.bind);
   }else refs.set(n.id,n.id);
   dependencies.set(n.id,pins);
  }
  const hasRef=ref=>typeof ref==='string'&&refs.has(ref);
  for(const [id,pins] of dependencies)if(!pins.every(hasRef))fail(type+'/'+id,'接線來源不在此模組（或子模組輸出不存在）');
  for(const [id,ref] of Object.entries(m.outputs))if(!hasRef(ref))fail(type+'/'+id,'輸出接腳沒有合法來源');
  const order=[],inFlight=new Set(),done=new Set();
  function visit(id){
   if(inFlight.has(id))fail(type+'/'+id,'不支援組合迴路');
   if(done.has(id))return;
   inFlight.add(id);
   for(const ref of dependencies.get(id)){const dep=refs.get(ref);if(dep!==null)visit(dep);}
   inFlight.delete(id);done.add(id);order.push(id);
  }
  for(const n of m.nodes)visit(n.id);
  const nodeMap=new Map(m.nodes.map(n=>[n.id,n]));
  validation.set(type,order.map(id=>nodeMap.get(id)));
 }
 const inputs=[...modules[root].inputs],gates=[],scopeMap=new Map();
 if(inputs.length>limits.totalInputs)fail(root,'根輸入超過 '+limits.totalInputs);
 function flatten(type,path,bindings){
  if(scopeMap.size>=limits.totalInstances)fail(path,'展開模組實例超過 '+limits.totalInstances);
  const scope={type,inputs:new Map(bindings),outputs:new Map()};
  scopeMap.set(path,scope);
  const local=new Map(bindings);
  for(const n of validation.get(type)){
   const id=path+'/'+n.id;
   if(n.module!==undefined){
    const bind=new Map(Object.entries(n.bind).map(([port,ref])=>[port,local.get(ref)]));
    const child=flatten(n.module,id,bind);
    for(const [k,v] of child.outputs)local.set(n.id+'.'+k,v);
   }else{
    if(gates.length>=limits.totalGates)fail(id,'展開閘數超過 '+limits.totalGates);
    gates.push({id,op:n.op,pins:n.pins.map(ref=>local.get(ref))});
    local.set(n.id,id);
   }
  }
  for(const [k,v] of Object.entries(modules[type].outputs))scope.outputs.set(k,local.get(v));
  return scope;
 }
 const graph=flatten(root,root,new Map(inputs.map(k=>[k,root+'/'+k])));
 const measure={inputs:inputs.length,outputs:graph.outputs.size,instances:scopeMap.size,gates:gates.length,depth:checkedDepth.get(root)};
 return {measure,
 netlist(){
  return {inputs:inputs.map(n=>[n,root+'/'+n]),
   outputs:[...graph.outputs],gates:gates.map(n=>({...n,pins:[...n.pins]})),
   scopePorts:[...scopeMap].map(([path,s])=>[path,{type:s.type,inputs:[...s.inputs],outputs:[...s.outputs]}])};
 },
 evaluate(bits){
  if(!keysIn(bits,inputs)||!Object.values(bits).every(v=>v===0||v===1))fail(root,'需要完整二進位根輸入');
  const nets=new Map(Object.entries(bits).map(([k,v])=>[root+'/'+k,v]));
  for(const gate of gates)nets.set(gate.id,evaluateGate[gate.op](...gate.pins.map(id=>nets.get(id))));
  const read=obj=>Object.fromEntries([...obj].map(([k,id])=>[k,nets.get(id)]));
  return {outputs:read(graph.outputs),netValue(id){return nets.get(id);},scope(path){
   if(!scopeMap.has(path))fail(path,'找不到展開後的子模組');
   const s=scopeMap.get(path);
   return {type:s.type,inputs:read(s.inputs),outputs:read(s.outputs)};
  }};
 }};
}
