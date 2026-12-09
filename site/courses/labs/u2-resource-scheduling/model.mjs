import {scheduleDAG} from './scheduler.mjs';
const definitions={
  add:[
    {id:'A',inputs:['x','y'],deps:[],kind:'ADD',duration:1},
    {id:'B',inputs:['z','w'],deps:[],kind:'ADD',duration:1},
    {id:'C',inputs:['RA','RB'],deps:['A','B'],kind:'ADD',duration:1}
  ],
  multiply:[
    {id:'A',inputs:['x','y'],deps:[],kind:'MUL',duration:2},
    {id:'B',inputs:['z','w'],deps:[],kind:'MUL',duration:2},
    {id:'C',inputs:['RA','RB'],deps:['A','B'],kind:'ADD',duration:1}
  ]
};
export const opIds=definitions.add.map(op=>op.id);

export function schedulingTrace(units,mode='add') {
  if((units!==1&&units!==2)||!Object.hasOwn(definitions,mode)) throw new RangeError('Invalid scheduling configuration.');
  const capacity=mode==='add'?{ADD:units}:{MUL:units,ADD:1};
  return scheduleDAG(definitions[mode],capacity,mode);
}

// Older articles and exports use the list of operations that start each cycle.
export function schedule(units) {
  return schedulingTrace(units).cycles.map(cycle=>cycle.started);
}

const ink='#203940',muted='#50666c',edge='#6c8587',accent='#065b53';
const paper='#fcf9f1',selected='#d9eee5',carry='#f6e7c7',slot='#eee9dc';
const width=400;
const text=(x,y,content,size=15,attrs='')=>`<text x="${x}" y="${y}" font-size="${size}" ${attrs}>${content}</text>`;
const mid=(x,y,content,size=15,attrs='')=>text(x,y,content,size,'text-anchor="middle" '+attrs);
const box=(x,y,w,h,fill=paper,stroke=edge,attrs='')=>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${stroke}" ${attrs}/>`;
const line=(d,color=edge,attrs='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="1.5" ${attrs}/>`;
const section=(y,label)=>text(12,y,label,15,'font-weight="bold"')+line(`M12 ${y+6}H388`,'#ccdbd2');
const mark=id=>`marker-end="url(#${id})"`;
const ids=ops=>ops.map(op=>op.id).join(', ')||'—';
const group='font-family="Arial,sans-serif" fill="'+ink+'"';

function graph(selectedOp,beat,trace,arrow,interactive) {
  const frame=trace.cycles[beat-1];
  let output=section(17,'Dependencies and readiness');
  const positions={A:[12,30],B:[12,62],C:[249,46]};
  for(const id of ['A','B']){
    const [,y]=positions[id];
    output+=line(`M154 ${y+13}L249 ${id==='A'?55:67}`,trace.jobs.get(id).finish<beat?accent:edge,mark(arrow));
  }
  for(const id of opIds){
    const [x,y]=positions[id],job=trace.jobs.get(id);
    const active=frame.started.includes(job),ongoing=frame.continuing.includes(job);
    const waiting=frame.waiting.some(op=>op.id===id);
    const emphasis=selectedOp.id===id;
    const label=job.inputs.map(input=>input==='RA'?'A':input==='RB'?'B':input).join(job.kind==='MUL'?' × ':' + ');
    const attrs=interactive?`data-op="${id}" tabindex="0" role="button" aria-label="選取 ${id}" aria-pressed="${emphasis}"`:'';
    const style=emphasis?'stroke-width="2.4"':waiting?'stroke-dasharray="4 3"':'';
    output+=`<g ${attrs}>`+box(x,y,142,25,ongoing?carry:active?selected:waiting?slot:paper,emphasis?accent:edge,style)+
      mid(x+71,y+17,`${id} = ${label}`,14,emphasis?'font-weight="bold"':'')+'</g>';
  }
  output+=text(12,106,'Ready: '+ids(frame.ready),15)+text(141,106,'Continuing: '+ids(frame.continuing),15)+
    text(279,106,'Start: '+ids(frame.started),15,'font-weight="bold"');
  return output;
}

function timing(current,beat,trace) {
  let output=section(130,'Resource timeline');
  const left=87,cellWidth=301/trace.cycles.length,y=160,row=24;
  for(const cycle of trace.cycles){
    const x=left+(cycle.beat-1)*cellWidth,highlight=cycle.beat===beat;
    output+=mid(x+cellWidth/2,153,'Cycle '+cycle.beat,13,highlight?'font-weight="bold"':'');
    for(const [index,resource] of trace.resources.entries()){
      const job=cycle.running.find(op=>op.unit===resource.unit&&op.kind===resource.kind);
      const continued=cycle.continuing.includes(job);
      const active=job?.id===current.id&&highlight;
      const fill=continued?carry:job?selected:highlight?slot:paper;
      output+=box(x,y+index*row,cellWidth-3,row-2,fill,active?accent:'#c2d2c9',active?'stroke-width="2"':'')+
        mid(x+(cellWidth-3)/2,y+16+index*row,job?(continued?job.id+' cont.':job.id):'—',13,active?'font-weight="bold"':'');
    }
  }
  for(const [index,{kind,unit}] of trace.resources.entries()) output+=text(12,y+16+index*row,kind+' '+unit,14);
  return output;
}

function datapath(op,beat,trace,marker,y) {
  const sharing=[...trace.jobs.values()].filter(job=>job.kind===op.kind&&job.unit===op.unit);
  const ports=[0,1].map(i=>[...new Set(sharing.map(job=>job.inputs[i]))]);
  const active=beat>=op.cycle&&beat<=op.finish;
  const carryBeat=beat>op.cycle&&active;
  const launching=beat===op.cycle;
  const write=beat===op.finish;
  let output=section(y,'Bound datapath · '+op.id);
  const top=y+39;
  output+=text(12,y+30,carryBeat?'Executing · no new operands':'Inputs to '+op.kind+' '+op.unit,13)+
    text(281,y+30,'Writeback',13);
  for(const [index,choices] of ports.entries()){
    const start=top+index*24,port=op.inputs[index];
    output+=box(12,start,94,22,launching?selected:paper)+mid(59,start+15,choices.join(' / '),13);
    output+=line(`M106 ${start+11}H127 M167 ${start+11}H178L197 ${top+16+index*14}`,launching?accent:edge,mark(marker));
    output+=box(127,start,40,22)+mid(147,start+15,choices.length>1?'MUX':'Wire',12);
    if(launching) output+=text(172,start+7,port,11,'font-weight="bold"');
  }
  output+=box(197,top+3,59,42,active?selected:paper)+
    mid(226,top+19,op.kind+' '+op.unit,13)+mid(226,top+37,op.kind==='ADD'?'+':'×',17)+
    line(`M256 ${top+24}H280`,write?accent:edge,mark(marker))+
    box(280,top+3,108,42,write?selected:paper)+mid(334,top+19,'R'+op.id,15)+
    mid(334,top+36,write?'Write at end':carryBeat?'Pending':'No write',12);
  return output;
}

export function diagram(units,id,{prefix='u2',interactive=false,mode='add',beat:chosenBeat,view='all',trace=schedulingTrace(units,mode)}={}) {
  const current=trace.jobs.get(id);
  const beat=Number.isInteger(chosenBeat)&&chosenBeat>=1&&chosenBeat<=trace.cycles.length?chosenBeat:current.cycle;
  const marker=prefix+'-tip';
  const datapathY=180+trace.resources.length*24;
  const timelineOnly=view==='timeline';
  const height=timelineOnly?datapathY-12:datapathY+95;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="${interactive?'group':'img'}" aria-label="${units} ${(mode==='add'?'adder':'multiplier')+(units===1?'':'s')}, operation ${id}, cycle ${beat}"><defs><marker id="${marker}" viewBox="0 0 8 7" refX="7" refY="3.5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="${edge}"/></marker></defs><g ${group}>`+
    graph(current,beat,trace,marker,interactive)+timing(current,beat,trace)+(timelineOnly?'':datapath(current,beat,trace,marker,datapathY))+'</g></svg>';
}

export function comparison(id,mode='add'){
  const views=[1,2].map(units=>diagram(units,id,{mode,prefix:'u2-panel-'+units}));
  const viewHeight=graphic=>Number(graphic.match(/viewBox="0 0 400 (\d+)"/)[1]);
  const height=Math.max(...views.map(viewHeight))+103,fullWidth=844;
  const panels=views.map((view,i)=>{
    const units=i+1,x=12+i*420,trace=schedulingTrace(units,mode);
    const graphic=view.replace('<svg ',`<svg x="${x}" y="83" width="400" height="${viewHeight(view)}" `);
    const name=mode==='add'?(units===1?'1 adder':'2 adders'):(units===1?'1 multiplier':'2 multipliers');
    return text(x+12,52,name,22,'font-weight="bold"')+
      text(x+12,73,`Op ${id} at cycle ${trace.jobs.get(id).cycle} · ${trace.cycles.length} total cycles`,15)+graphic;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fullWidth} ${height}" width="${fullWidth}" height="${height}" role="img"><title>Resource-constrained scheduling comparison</title><path d="M422 37V${height-14}" stroke="#bacdc4"/><g ${group}>`+
    text(24,25,'Resource-constrained scheduling',21,'font-weight="bold"')+panels+'</g></svg>';
}
