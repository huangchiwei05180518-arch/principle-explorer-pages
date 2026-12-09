import {ink,label,svg,wire} from './svg.mjs';
import {ops,byId,successors,steps,reference,height,force,solveFour} from './lecture-method-model.mjs';

const modes=[
  {value:'ilp',label:'四拍可行性'}
];
const modeValue=value=>modes.some(mode=>mode.value===value)?value:'ilp';
const number=(value,values,fallback)=>values.includes(Number(value))?Number(value):fallback;
const capacities=[1,2,3,4];
const operation=value=>number(value,ops.map(op=>op.id),6);
const windowText=([first,last])=>first===last?''+first:first+'–'+last;
const signed=value=>Math.abs(value)<1e-9?'0.00':(value>0?'+':'−')+Math.abs(value).toFixed(2);

export function initial(params){
  const mode=modeValue(params.get('method'));
  const op=operation(params.get('op'));
  const mul=number(params.get('mul'),capacities,2);
  const alu=number(params.get('alu'),capacities,2);
  const rawBeat=Number(params.get('beat'));
  const beat=Number.isInteger(rawBeat)?rawBeat:0;
  const [first,last]=reference.get(op);
  return {mode,op,mul,alu,beat:mode==='force'?(beat>=first&&beat<=last?beat:first):1};
}

export function parameters(state){
  const {mode,op,mul,alu,beat}=state;
  return {method:mode,op,...(mode==='force'?{beat}:{mul,alu})};
}

export function update(state,key,value){
  switch(key){
    case 'mode': return initial(new URLSearchParams({method:value,op:state.op}));
    case 'op': {
      const op=operation(value);
      if(op===state.op) return state;
      return {...state,op,beat:state.mode==='force'?reference.get(op)[0]:state.beat};
    }
    case 'mul': {
      const mul=number(value,capacities,state.mul);
      return {...state,mul};
    }
    case 'alu': return {...state,alu:number(value,capacities,state.alu)};
    case 'beat': {
      const beat=Number(value),[first,last]=reference.get(state.op);
      return Number.isInteger(beat)&&beat>=first&&beat<=last?{...state,beat}:state;
    }
    default: return state;
  }
}

const bodyInk='#202f39',mulFill='#abe9d8',aluFill='#ded8f5';
const mid=(x,y,text,extra='')=>label(x,y,text,'text-anchor="middle" '+extra);
const caption=(y,text)=>label(8,y,text,'font-size="14" font-weight="bold"');
const focus='<style>.l11-node:focus-visible circle{stroke:#994916;stroke-width:4}</style>';

export function dependency(title,state,assigned,{interactive=true,stage=null,legend='',priorities=false,overlay='',terminals:showTerminals=true}={}){
  const total=Math.max(...assigned.values());
  const pitch=Math.max(25,Math.min(43,168/total));
  const entry={x:201,y:43},exit={x:206,y:82+total*pitch};
  const nodes=ops.map(op=>({...op,y:78+(assigned.get(op.id)-1)*pitch}));
  const positions=new Map(nodes.map(op=>[op.id,op]));
  const lines=Array.from({length:total},(_,i)=>{
    const y=78+i*pitch+15;
    return wire('M25 '+y+'H384','#7264a6')+label(8,y-9,i+1,'fill="#564785" font-size="14"');
  }).join('');
  const pairs=nodes.flatMap(op=>[
    ...op.deps.map(id=>[positions.get(id),op]),
    ...(showTerminals&&!op.deps.length?[[entry,op]]:[]),
    ...(showTerminals&&!successors.get(op.id).length?[[op,exit]]:[])
  ]);
  const links=pairs.map(([a,b])=>{
    const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);
    const line=(distance,from)=>distance/Math.hypot(dx/(from.id?11.5:17),dy/(from.id?11.5:10));
    const base=line(1,a),end=line(1,b)+5/l;
    const x=b.x-dx*end,y=b.y-dy*end;
    const color=a.id===state.op||b.id===state.op?'#944519':bodyInk;
    return wire('M'+(a.x+dx*base)+' '+(a.y+dy*base)+'L'+x+' '+y,color)+
      '<path d="M'+(x+dx*5/l)+' '+(y+dy*5/l)+'L'+(x-dy*2.7/l)+' '+(y+dx*2.7/l)+'L'+(x+dy*2.7/l)+' '+(y-dx*2.7/l)+'Z" fill="'+color+'"/>';
  }).join('');
  const terminals=(showTerminals?[entry,exit]:[]).map(({x,y})=>
    '<ellipse cx="'+x+'" cy="'+y+'" rx="17" ry="10" fill="#f0edf6" stroke="'+ink+'"/>'+mid(x,y+4,'NOP','font-size="10" font-weight="bold"')).join('');
  const items=nodes.map(op=>{
    const isActive=stage?.chosen.some(item=>item.id===op.id),isReady=stage?.ready.some(item=>item.id===op.id);
    const selected=op.id===state.op;
    const aria=interactive?' class="l11-node" role="button" tabindex="0" aria-label="運算 v'+op.id+
      '" aria-pressed="'+selected+'" data-view-action="op" data-view-value="'+op.id+'"':'';
    return '<g'+aria+'><circle cx="'+op.x+'" cy="'+op.y+'" r="11.5" fill="'+(op.kind==='mul'?mulFill:aluFill)+
      '" stroke="'+(selected?'#944519':bodyInk)+'" stroke-width="'+(selected||isActive?2.8:1.2)+'"'+(isReady&&!isActive?' stroke-dasharray="3 2"':'')+'/>'+
      mid(op.x,op.y+4,priorities?height.get(op.id):op.sign,'font-size="14"')+
      label(op.x+14,op.y+4,'v'+op.id,'font-size="13"'+(selected?' font-weight="bold"':''))+'</g>';
  }).join('');
  const drawing=svg(396,exit.y+(legend?35:15),title,(interactive?focus:'')+caption(18,title)+lines+overlay+links+terminals+items+(legend?label(8,exit.y+28,legend,'font-size="13"'):''));
  return interactive?drawing.replace('role="img"','role="group"'):drawing;
}

const boundary=which=>new Map(ops.map(op=>[op.id,reference.get(op.id)[which]]));
const windowsNote=op=>{
  const [first,last]=reference.get(op.id);
  const front=op.deps.map(id=>'v'+id).join('、');
  const back=successors.get(op.id).map(next=>'v'+next.id).join('、');
  return 'v'+op.id+' 最早第 '+first+' 步（前驅 '+(front||'入口 NOP')+'），最晚第 '+last+' 步（後繼 '+(back||'出口 NOP')+'）。可移動 '+(last-first)+' 步。';
};

function loadChart(result){
  const rows=['mul','alu'].map((kind,i)=>{
    const y=75+i*66;
    return label(8,y-18,kind.toUpperCase(),'font-size="13" font-weight="bold"')+
      steps.map((step,j)=>{
        const x=67+j*79,a=result.beforeLoad[kind][j],b=result.afterLoad[kind][j];
        return '<rect x="'+x+'" y="'+(y-12*a)+'" width="14" height="'+12*a+'" fill="#f6f3ea" stroke="#576670"/>'+
          '<rect x="'+(x+18)+'" y="'+(y-12*b)+'" width="14" height="'+12*b+'" fill="'+(kind==='mul'?mulFill:aluFill)+'" stroke="#576670"/>'+
          mid(x+16,y+17,a.toFixed(2)+' → '+b.toFixed(2),'font-size="14"');
      }).join('')+wire('M60 '+y+'H385','#879da0');
  }).join('');
  return svg(396,169,'Expected resource use before and after assignment',
    caption(18,'Expected use · before → after')+steps.map((step,i)=>mid(83+i*79,36,step,'font-size="13" font-weight="bold"')).join('')+rows);
}

function variables(state,result){
  const op=byId.get(state.op);
  const [first,last]=reference.get(op.id);
  const options=steps.filter(step=>first<=step&&step<=last);
  const selected=result?.assigned.get(op.id);
  const model=options.map((step,i)=>{
    const x=63+i*81,flag=selected===step;
    return '<rect x="'+(x-27)+'" y="37" width="54" height="40" fill="'+(flag?mulFill:'#f4f1e8')+'" stroke="'+ink+'"/>'+
      mid(x,61,'x'+op.id+','+step+' = '+(result?(flag?1:0):'?'),'font-size="14" font-weight="bold"');
  }).join('');
  const occupancy=['mul','alu'].map((kind,i)=>
    label(9,113+i*30,kind.toUpperCase(),'font-size="14"')+
    steps.map((step,j)=>mid(90+j*79,113+i*30,result?result.occupancy[kind][j]+' / '+state[kind]:'—','font-size="14"')).join('')).join('');
  return svg(396,156,'Binary start options and resource constraints',
    caption(19,'v'+op.id+' · binary start choices')+model+
    steps.map((step,j)=>mid(90+j*79,91,step,'font-size="13" font-weight="bold"')).join('')+occupancy);
}

export function frame(state){
  const op=byId.get(state.op),{mode,beat,mul,alu}=state;
  const controls=[{key:'mode',label:'講義圖解',kind:'select',value:mode,options:modes}];
  const capacity=(key,title,value)=>({key,label:title,kind:'select',value,options:capacities.map(n=>({value:n,label:n+' 顆'+(mode==='ilp'?' '+title:'')}))});
  const views=[],exports=[];
  const add=(id,title,create)=>{
    views.push({id,label:title,graphic:create(true)});
    exports.push({label:'匯出'+title,name:'l11-'+id+'-v'+op.id+'.svg',content:()=>create(false)});
  };
  let note=windowsNote(op);
  if(mode==='force'){
    const [first,last]=reference.get(op.id);
    const result=force(op.id,beat);
    controls.push({key:'beat',label:'固定 v'+op.id+' 的步數',value:beat,options:steps.filter(step=>first<=step&&step<=last).map(step=>({value:step,label:'第 '+step+' 步'}))});
    add('force-before','固定前',interactive=>dependency('Before · L11 p. 36',state,boundary(0),{interactive}));
    add('force-after','固定後',interactive=>dependency('ASAP after pinning v'+op.id+' to '+beat,state,new Map([...result.after].map(([id,[start]])=>[id,start])),{interactive}));
    add('force-load','資源分布',()=>loadChart(result));
    const affected=result.changes.filter(c=>c.id!==op.id)
      .map(c=>'v'+c.id+' '+windowText(c.before)+'→'+windowText(c.window)+'（'+signed(c.score)+'）');
    note='固定 v'+op.id+' 在第 '+beat+' 步。自身 '+signed(result.self)+'，總 force '+signed(result.total)+'。'+(affected.length?'連帶變化 '+affected.join('、')+'。':'其他可排時窗維持原值。');
  }
  if(mode==='ilp'){
    controls.push(capacity('mul','乘法器',mul),capacity('alu','ALU',alu));
    const result=solveFour(mul,alu);
    if(result) add('ilp-solution','四拍排程',interactive=>dependency('Feasible schedule · L11 pp. 51–54',state,result.assigned,{interactive}));
    add('ilp-vars','變數與資源',()=>variables(state,result));
    note=result?'四拍可行。v'+op.id+' 可排第 '+windowText(reference.get(op.id))+' 步，這組解取第 '+result.assigned.get(op.id)+' 步。最長依賴鏈已需要四拍。':
      '遍歷所有時窗內的安排後，這組資源無法在四拍完成。v'+op.id+' 可選第 '+windowText(reference.get(op.id))+' 步。';
  }
  return {controls,views,note,exports,readings:[{label:'L11 講義原例',value:'各運算耗時 1 拍'}]};
}
