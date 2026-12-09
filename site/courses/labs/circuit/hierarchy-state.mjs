import {sixRowsModules,solveSixRows} from './hierarchy-six.mjs';

const root='tree',format='principle-hierarchy-project',template='u7-six-row-csa';
const version=1;
const limit=96;
export const maxProjectBytes=16384;
export const initialValues=Object.freeze([15,7,3,5,9,3]);
const authored=sixRowsModules();
const known=(r,k)=>Object.hasOwn(r,k);
const inputs='abcdef'.split('');
const idPattern=/^[a-z][a-z0-9_]{0,31}$/;
const isBitWord=x=>Number.isInteger(x)&&x>=0&&x<=15;
const natural=(x)=>/^(0|[1-9][0-9]?)$/.test(x);
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>known(x,k));
const fail=message=>{throw Error(message);};
const overrideKey=o=>o.path+'/'+o.node+'.'+o.pin;
const isId=x=>typeof x==='string'&&idPattern.test(x);
function scopeType(modules,path,isolate=false){
 if(typeof path!=='string'||path.length>165)fail('階層路徑不合法。');
 const levels=path.split('/');
 if(levels.shift()!==root||levels.length>4||!levels.every(isId))fail('不在此專案的模組路徑。');
 let type=root;
 for(const id of levels){
  const n=modules[type].nodes.find(x=>x.id===id&&x.module);
  if(!n)fail('找不到這個子模組：'+path);
  if(isolate){
   const count=Object.values(modules).reduce((a,m)=>a+m.nodes.filter(y=>y.module===n.module).length,0);
   if(count>1){
    let index=0;while(known(modules,'scope'+index))index++;
    const alias='scope'+index;
    modules[alias]=structuredClone(modules[n.module]);n.module=alias;
   }
  }
  type=n.module;
 }
 return type;
}
function links(modules,path,id){
 const n=modules[scopeType(modules,path)].nodes.find(x=>x.id===id);
 if(!n)return [];
 return n.module?Object.entries(n.bind).map(([key,value])=>({key,value})):
  n.pins.map((value,key)=>({key:String(key),value}));
}
function sources(modules,path,id){
 const def=modules[scopeType(modules,path)];
 return [...def.inputs,...def.nodes.flatMap(n=>n.id===id?[]:n.module?
  Object.keys(modules[n.module].outputs).map(k=>n.id+'.'+k):[n.id])];
}
function reconfigure(values,overrides){
 const modules=sixRowsModules();
 for(const {path,node,pin,source} of overrides.values()){
  const n=modules[scopeType(modules,path,true)].nodes.find(x=>x.id===node);
  if(n.module)n.bind[pin]=source;
  else n.pins[Number(pin)]=source;
 }
 return {modules,bits:values,overrides,result:solveSixRows(values,modules)};
}
function checkOverride(o){
 if(!exact(o,['path','node','pin','source'])||!isId(o.node)||typeof o.pin!=='string'||
    !(isId(o.pin)||natural(o.pin))||typeof o.source!=='string'||o.source.length>65||
    !links(authored,o.path,o.node).some(x=>x.key===o.pin)||!sources(authored,o.path,o.node).includes(o.source))
  fail('階層接線或接腳不合法。');
}
function decode(text){
 if(typeof text!=='string'||text.length>maxProjectBytes||new TextEncoder().encode(text).length>maxProjectBytes)
  fail('階層 JSON 超過 16 KiB。');
 let raw;
 try{raw=JSON.parse(text);}catch{fail('檔案不是有效的 JSON。');}
 if(raw?.format!==format)fail('這不是六列壓縮樹的階層 JSON。一般電路 JSON 請回原工作台開啟。');
 if(raw.version!==version||raw.template!==template)fail('此階層 JSON 的版本或範本不支援。');
 if(!exact(raw,['format','version','template','inputs','overrides'])||!exact(raw.inputs,inputs)||
   !inputs.every(k=>isBitWord(raw.inputs[k]))||!Array.isArray(raw.overrides)||raw.overrides.length>limit)
  fail('階層 JSON 欄位不合法、輸入不完整，或接線修改超過 '+limit+' 筆。');
 const overrides=new Map();
 for(const o of raw.overrides){
  checkOverride(o);
  const key=overrideKey(o);
  if(overrides.has(key))fail('同一接腳不能重複指定。');
  overrides.set(key,o);
 }
 return reconfigure(inputs.map(k=>raw.inputs[k]),overrides);
}
export function createEditor(){
 let model=reconfigure([...initialValues],new Map()),history=[],message='';
 const originals=model.result;
 function keep(candidate,note){
  history.push(model);if(history.length>30)history.shift();
  model=candidate;message=note;
 }
 return {
  get result(){return model.result;},get values(){return [...model.bits];},get canUndo(){return !!history.length;},get message(){return message;},originals,
  describe(path){
   // Only expose the public view, not mutable circuit state.
   return {def:structuredClone(model.modules[scopeType(model.modules,path)]),view:model.result.scope(path)};
  },
  inputs(index,value){
   if(!Number.isInteger(index)||index<0||index>=6||!isBitWord(value))fail('請輸入 0 到 15。');
   const next=[...model.bits];next[index]=value;
   keep(reconfigure(next,model.overrides),'輸入變更，已重讀目前接線。');
  },
  sources(path,node){return sources(model.modules,path,node);},
  links(path,node){return links(model.modules,path,node);},
  rewire(path,node,pin,source){
   const o={path,node,pin,source};checkOverride(o);
   const prev=links(model.modules,path,node).find(p=>p.key===pin).value;
   if(prev===source)return;
   const original=links(authored,path,node).find(p=>p.key===pin).value;
   const overrides=new Map(model.overrides);
   if(original===source)overrides.delete(overrideKey(o));else overrides.set(overrideKey(o),o);
   if(overrides.size>limit)fail('改線數超過 '+limit+' 筆。');
   const next=reconfigure(model.bits,overrides);
   keep(next,`${node}.${pin}：${prev} → ${source}。總和 ${model.result.total} → ${next.result.total}。`);
  },
  simulationSnapshot(){return {modules:structuredClone(model.modules),values:[...model.bits]};},
  exportJSON(){
   return JSON.stringify({format,version,template,
    inputs:Object.fromEntries(inputs.map((k,i)=>[k,model.bits[i]])),
    overrides:[...model.overrides.values()].sort((a,b)=>overrideKey(a).localeCompare(overrideKey(b),'en'))
   },null,2)+'\n';
  },
  importJSON(text){
   const next=decode(text);
   keep(next,'階層專案已載入；這次載入可以復原。');
  },
  undo(){if(!history.length)return;model=history.pop();message='已還原上一步。';},
  reset(){keep(reconfigure([...initialValues],new Map()),'已重新載入原範例。');},
 };
}
