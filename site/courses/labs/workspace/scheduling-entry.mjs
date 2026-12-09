// Direct links to the original L11 window view become inputs to the reusable editor.
export function schedulingEntry(params){
 if(params.get('lab')!=='l11-methods')return null;
 if(params.has('course')&&params.get('course')!=='vlsi-design')return null;
 const method=params.get('method');
 if(method!==null&&method!==''&&method!=='window'&&method!=='hu'&&method!=='force'&&method!=='ilp')return null;
 const op=Number(params.get('op'));
 const n=Number.isInteger(op)&&op>=1&&op<=11?op:6;
 const query=new URLSearchParams({example:'l11',op:'v'+n});
 if(method==='hu'){
  query.set('mode','hu');
  const units=Number(params.get('mul')),beat=Number(params.get('beat'));
  if(Number.isInteger(units)&&units>=1&&units<=4)query.set('units',units);
  if(Number.isInteger(beat)&&beat>=1&&beat<=11)query.set('beat',beat);
 }
 if(method==='force'){
  query.set('mode','force');query.set('deadline','4');
  const beat=Number(params.get('beat'));
  if(Number.isInteger(beat)&&beat>=1&&beat<=4)query.set('beat',beat);
  if(params.get('view')==='force-load')query.set('view','load');
 }
 if(method==='ilp'){
  query.set('mode','ilp');query.set('deadline','4');
  for(const key of ['mul','alu']){
   const v=Number(params.get(key));if(Number.isInteger(v)&&v>=1&&v<=4)query.set(key,v);
  }
  if(params.get('view')==='ilp-vars')query.set('view','vars');
 }
 return '../u2-resource-scheduling/editor/?'+query;
}
