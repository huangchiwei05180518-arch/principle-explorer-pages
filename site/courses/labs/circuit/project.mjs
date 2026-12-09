import {emitCmos} from './cmos-deck-shared.mjs';
import {simulator} from '../../../vlsi-test/circuit-editor/engine.mjs';
import {searchTest} from '../../../vlsi-test/circuit-editor/atpg.mjs';
// Limits belong to each tool, not to the shared circuit's connectivity rules.
export const circuitLimits=Object.freeze({nodes:48,inputs:12,outputs:8});
export const atpgLimits=Object.freeze({inputs:8,expandedNodes:60});
export const kinds=Object.freeze({INPUT:[],NOT:['A'],BUF:['A'],AND:['A','B'],OR:['A','B'],NAND:['A','B'],NOR:['A','B'],XOR:['A','B'],MUX:['D0','D1','S'],OUTPUT:['來源']});
const item=(id,type,name,...pins)=>({id,type,name,pins});
const i=(id,name)=>item(id,'INPUT',name);
const o=(id,name,src)=>item(id,'OUTPUT',name,src);
export const templates={
  blank:['空白電路',[i('a','A'),o('y','Y',null)]],
  mux:['2:1 傳輸閘 MUX',[i('d0','D0'),i('d1','D1'),i('s','S'),item('m','MUX','MUX','d0','d1','s'),o('y','Y','m')]],
  inverter:['CMOS 反相器',[i('a','A'),item('g','NOT','INV','a'),o('y','Y','g')]],
  nand:['二輸入 NAND',[i('a','A'),i('b','B'),item('g','NAND','NAND','a','b'),o('y','Y','g')]],
  nor:['二輸入 NOR',[i('a','A'),i('b','B'),item('g','NOR','NOR','a','b'),o('y','Y','g')]],
  half:['半加器',[i('a','A'),i('b','B'),item('sum','XOR','X1','a','b'),item('carry','AND','A1','a','b'),o('s','SUM','sum'),o('c','CARRY','carry')]],
  full:['全加器',[i('a','A'),i('b','B'),i('ci','CIN'),item('x','XOR','X1','a','b'),item('s','XOR','X2','x','ci'),item('g1','AND','G1','a','b'),item('g2','AND','G2','x','ci'),item('c','OR','OR1','g1','g2'),o('sy','SUM','s'),o('co','COUT','c')]],
  mult:['2×2 無號陣列乘法器',[i('a0','A0'),i('a1','A1'),i('b0','B0'),i('b1','B1'),item('p00','AND','A0B0','a0','b0'),item('p10','AND','A1B0','a1','b0'),item('p01','AND','A0B1','a0','b1'),item('p11','AND','A1B1','a1','b1'),item('s1','XOR','X1','p10','p01'),item('c1','AND','CARRY1','p10','p01'),item('s2','XOR','X2','p11','c1'),item('c2','AND','CARRY2','p11','c1'),o('y0','Y0','p00'),o('y1','Y1','s1'),o('y2','Y2','s2'),o('y3','Y3','c2')]]
};
export function preset(key){
  const [title,ns]=Object.hasOwn(templates,key)?templates[key]:templates.mux, nodes=structuredClone(ns);
  const inputs=nodes.filter(n=>n.type==='INPUT'), stimulus=key==='mux'?'s':inputs[0]?.id??null;
  return {version:1,title,nodes,bits:Object.fromEntries(inputs.map(n=>[n.id,+(key==='mux'&&n.id==='d1')])),stimulus,load:20};
}
export const emptyProject=()=>({version:1,title:'未命名電路',nodes:[],bits:{},stimulus:null,load:20});
export const validPosition=v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=10000);
export function validate(p,complete=false){
  if(!p||p.version!==1||typeof p.title!=='string'||!p.title.trim()||p.title.length>70||!Array.isArray(p.nodes)||p.nodes.length>circuitLimits.nodes||
     !p.bits||typeof p.bits!=='object'||Array.isArray(p.bits)||!Number.isFinite(p.load)||p.load<1||p.load>200)throw Error('專案格式不符（最多 '+circuitLimits.nodes+' 個元件，負載 1–200 fF）。');
  const map=new Map(), names=new Set();
  for(const n of p.nodes){
    if(!n||typeof n.id!=='string'||!/^[a-z][a-z0-9]{0,15}$/.test(n.id)||map.has(n.id)||!Object.hasOwn(kinds,n.type)||
       typeof n.name!=='string'||!n.name.trim()||n.name.length>14||names.has(n.name.toUpperCase())||!Array.isArray(n.pins)||n.pins.length!==kinds[n.type].length)
      throw Error('元件名稱須唯一、長度為 1–14 字，且腳位格式須正確。');
    if(n.xy!==undefined&&!validPosition(n.xy))throw Error('元件位置格式不正確。');
    names.add(n.name.toUpperCase()); map.set(n.id,n);
  }
  const ins=p.nodes.filter(n=>n.type==='INPUT'), outs=p.nodes.filter(n=>n.type==='OUTPUT');
  const probes=p.probes??[];
  if(!Array.isArray(probes)||probes.length>4||new Set(probes).size!==probes.length||probes.some(id=>!map.has(id)||['INPUT','OUTPUT'].includes(map.get(id).type)))throw Error('探針最多四個，須接到現有的內部元件。');
  if(p.pulse!==undefined&&!["step","pulse"].includes(p.pulse))throw Error('無法辨認輸入切換方式。');
  if(ins.length>circuitLimits.inputs||outs.length>circuitLimits.outputs||!ins.every(n=>Object.hasOwn(p.bits,n.id)&&[0,1].includes(p.bits[n.id]))||
    Object.keys(p.bits).some(id=>map.get(id)?.type!=='INPUT')||
    (p.stimulus!==null&&map.get(p.stimulus)?.type!=='INPUT'))throw Error('最多 '+circuitLimits.inputs+' 個輸入、'+circuitLimits.outputs+' 個輸出；請確認輸入設定和切換端。');
  if(complete&&(!ins.length||!outs.length))throw Error('先放至少一個輸入、輸出。');
  const active=new Set(), seen=new Set(), sorted=[];
  function visit(n){
    if(active.has(n.id))throw Error('組合電路不能接成回授。');
    if(seen.has(n.id))return;
    active.add(n.id);
    for(let j=0;j<n.pins.length;j++){
      const src=n.pins[j];
      if(src===null){if(complete)throw Error(n.name+' 的 '+kinds[n.type][j]+' 尚未接線。'); continue;}
      const s=map.get(src);
      if(!s||s.type==='OUTPUT')throw Error(n.name+' 的接線來源不合法。');
      visit(s);
    }
    active.delete(n.id); seen.add(n.id); sorted.push(n);
  }
  p.nodes.forEach(visit);
  return {sorted,ins,outs,map};
}
export function evaluateCircuit(p){
 const {sorted}=validate(p,true),values=new Map();
 for(const n of sorted){
  const [a,b,c]=n.pins.map(id=>values.get(id));
  const result=({INPUT:()=>p.bits[n.id],OUTPUT:()=>a,BUF:()=>a,NOT:()=>1-a,
   AND:()=>a&b,OR:()=>a|b,XOR:()=>a^b,NAND:()=>1-(a&b),NOR:()=>1-(a|b),MUX:()=>c?b:a})[n.type]();
  values.set(n.id,result);
 }
 return values;
}

export function atpgLimitReason(p){
 const {ins,sorted}=validate(p);
 if(ins.length>atpgLimits.inputs)return '目前有 '+ins.length+' 個輸入；ATPG 搜尋最多 '+atpgLimits.inputs+' 個。仍可編輯、查看網表或模擬波形。';
 const expanded=sorted.reduce((total,n)=>total+(n.type==='MUX'?4:1),0);
 if(expanded>atpgLimits.expandedNodes)return '展開後有 '+expanded+' 個邏輯節點；ATPG 最多 '+atpgLimits.expandedNodes+' 個。仍可編輯、查看網表或模擬波形。';
 return null;
}

export function gateModel(p){
  const {sorted,ins,outs}=validate(p,true), ref=new Map(), nodes=[], aliases=new Map();
  const push=(kind,label,inputs=[])=>{
    const id='n'+(nodes.length+1); nodes.push({id,kind,label,x:0,y:0,inputs});return id;
  };
  const add=n=>{
    const args=n.pins.map(k=>ref.get(k));
    let id;
    if(n.type==='MUX'){
      const [a,b,s]=args;
      const sn=push('NOT','S反相',[s]), lo=push('AND','D0支路',[a,sn]), hi=push('AND','D1支路',[b,s]);
      id=push('OR',n.name.slice(0,12),[lo,hi]);
    }else id=push(n.type,n.name.slice(0,12),args);
    ref.set(n.id,id); aliases.set(id,n.id);
  };
  ins.forEach(add);
  sorted.filter(n=>n.type!=='INPUT'&&n.type!=='OUTPUT').forEach(add);
  outs.forEach(add);
  if(nodes.length>atpgLimits.expandedNodes)throw Error('展開 MUX 後超過測試工具的 '+atpgLimits.expandedNodes+' 節點上限。');
  return {nodes,ref,aliases,ins,outs};
}
export function logicRun(p,site,bit=0,pin=null){
  if(site){const reason=atpgLimitReason(p);if(reason)throw Error(reason);}
 const model=gateModel(p);
  if(site&&!model.ref.has(site))throw Error('故障所在元件不存在。');
  if(![0,1].includes(bit))throw Error('固定值只能是 0 或 1。');
  let fault=site?{id:model.ref.get(site),value:bit}:null;
  if(fault&&pin!==null){
    const n=p.nodes.find(n=>n.id===site);
    if(!Number.isInteger(pin)||pin<0||pin>=n.pins.length||n.type==='MUX')throw Error('該腳位不支援分支故障。');
    fault.index=pin;
  }
  const values=model.ins.map(n=>p.bits[n.id]), simulate=simulator(model.nodes,fault);
  return {...model,fault,current:simulate(values),frames:fault?searchTest(model.nodes,fault):[],simulate};
}
export function hyperedges(p){
  const {map}=validate(p);
  return [...map.values()].filter(n=>n.type!=='OUTPUT').map(n=>({
    id:n.id,driver:n.name,sinks:[...map.values()].flatMap(to=>to.pins.flatMap((from,j)=>
      from===n.id?[{component:to.name,pin:kinds[to.type][j]}]:[]))
  }));
}
export function spiceProject(p,options={}){return emitCmos(p,validate(p,true),options);}
export function waveData(result,signals){
  const map=new Map(result.variableNames.map((n,k)=>[n.toLowerCase(),result.data[k].values]));
  const x=map.get('time')?.map(v=>v*1e9);
  const rows=signals.map(s=>({id:s.id,name:s.name,values:map.get('v('+s.net+')')}));
  if(!(x?.length>1)||rows.some(r=>r.values?.length!==x.length))throw Error('模擬器未回傳完整波形。');
  return {x,rows};
}
