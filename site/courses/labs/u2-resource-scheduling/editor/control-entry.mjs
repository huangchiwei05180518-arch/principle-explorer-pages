import {controlExample} from './binding-trace.mjs?v=binding-ledger-1';
export const controlMultiplyExample=controlExample.map(([id,kind,a,b,d],j)=>[id,j<2?'MUL':kind,a,b,j<2?'2':d]);

export function controlLink(params){
 const example=params.get('example'),mode=params.get('mode'),isMultiply=example==='control-mul'||mode==='multiply';
 const legacy=mode==='add'||mode==='multiply';
 const exact=example==='control-c'||example==='control-mul'||legacy;
 const isControl=exact||mode==='control';
 if(!isControl)return null;
 const numeric=(key,fall)=>{
  const raw=params.get(key);
  return /^[0-4]$/.test(raw??'')?Number(raw):fall;
 };
 const units=legacy?params.get('units')==='2'?2:1:numeric('units',1);
 const counts=isMultiply?{ADD:numeric('alu',1),MUL:units}:{ADD:units,MUL:numeric('mul',legacy?0:1)};
 const raw=params.get('view');
 return {preset:exact?isMultiply?controlMultiplyExample:controlExample:null,
  kind:isMultiply?'MUL':'ADD',counts,legacy,beat:Number(params.get('beat')),op:params.get('op'),
  view:['timing','wiring','schedule'].includes(raw)?raw:null};
}
export function controlFocus(report,link){
 if(!link)return {op:null,beat:1};
 const valid=Number.isSafeInteger(link.beat)&&link.beat>=1&&link.beat<=report.steps.length;
 const at=valid?report.steps[link.beat-1]:null;
 const memberships=new Set(report.units.flatMap(u=>u.members.map(o=>o.op)));
 const selected=memberships.has(link.op)?link.op:(at??(link.legacy?report.steps[0]:null))?.units.find(u=>u.op)?.op??null;
 if(!selected)return {op:null,beat:1};
 const row=at?.units.some(u=>u.op===selected)?at:report.steps.find(r=>r.units.some(u=>u.op===selected));
 return {op:selected,beat:row?.beat??1};
}
