import {ink,label,svg,wire} from './svg.mjs';

// L11 p. 32 uses unit-time windows. The list schedule on p. 28 uses two-cycle multipliers.
const operations=[
  [1,'×',[],55,62],[2,'×',[],118,62],[3,'×',[1,2],83,106],
  [4,'−',[3],83,150],[5,'−',[4,7],135,194],
  [6,'×',[],194,62],[7,'×',[6],194,106],[8,'×',[],264,62],
  [9,'+',[8],264,106],[10,'+',[],339,62],[11,'<',[10],339,106]
].map(([id,sign,deps,x,y])=>({id,sign,deps,x,y,kind:sign==='×'?'mul':'alu',duration:sign==='×'?2:1}));
export {operations as lectureOperations};
const byId=new Map(operations.map(op=>[op.id,op]));
const order=[...operations].sort((a,b)=>a.y-b.y);
const successors=new Map(operations.map(op=>[op.id,operations.filter(other=>other.deps.includes(op.id))]));
const downstream=new Map(), earliest=new Map(), latest=new Map();
for(const op of order) earliest.set(op.id,1+Math.max(0,...op.deps.map(id=>earliest.get(id))));
const horizon=Math.max(...earliest.values());
for(const op of [...order].reverse()){
  const next=successors.get(op.id);
  downstream.set(op.id,op.duration+Math.max(0,...next.map(child=>downstream.get(child.id))));
  latest.set(op.id,Math.min(horizon+1,...next.map(child=>latest.get(child.id)))-1);
}
const bands=Array.from({length:horizon},(_,i)=>i+1);
const distribution=kind=>bands.map(beat=>operations.reduce((sum,op)=>{
  const first=earliest.get(op.id),last=latest.get(op.id);
  return sum+(op.kind===kind&&first<=beat&&beat<=last?1/(last-first+1):0);
},0));

const center=(x,y,text,extra='')=>label(x,y,text,'text-anchor="middle" '+extra);
const names=items=>items.map(({id})=>'v'+id).join('、');
const validUnits=value=>[1,2,3].includes(Number(value));
const laneLabel=job=>job.kind==='mul'?'MUL '+job.slot:'ALU';
export function schedule(units) {
  if(![1,2,3].includes(units)) throw new RangeError('Expected one to three multipliers');
  const finish=new Map(),cycles=[];
  let running=[];
  for(let beat=1;finish.size<operations.length;beat++){
    running=running.filter(item=>item.finish>=beat);
    const ready=operations.filter(item=>!finish.has(item.id)&&item.deps.every(id=>finish.has(id)&&finish.get(id)<beat))
      .sort((a,b)=>downstream.get(b.id)-downstream.get(a.id)||a.id-b.id);
    const started=['mul','alu'].flatMap(kind=>{
      const occupied=new Set(running.filter(item=>item.kind===kind).map(item=>item.slot));
      const free=Array.from({length:kind==='mul'?units:1},(_,i)=>i+1).filter(slot=>!occupied.has(slot));
      return ready.filter(item=>item.kind===kind).slice(0,free.length).map((item,i)=>({
        ...item,start:beat,finish:beat+item.duration-1,slot:free[i]
      }));
    });
    const waiting=ready.filter(item=>!started.some(job=>job.id===item.id));
    for(const job of started) finish.set(job.id,job.finish);
    running=[...running,...started];
    cycles.push({beat,running,started,waiting});
  }
  while(cycles.length<Math.max(...finish.values())){
    const beat=cycles.length+1;
    cycles.push({beat,running:running.filter(item=>item.finish>=beat),started:[],waiting:[]});
  }
  return cycles;
}

export function initial(params) {
  const units=validUnits(params.get('mul'))?Number(params.get('mul')):3;
  const beat=Number(params.get('beat'));
  const op=Number(params.get('op'));
  return {units,beat:Number.isInteger(beat)&&schedule(units)[beat-1]?beat:1,op:byId.has(op)?op:null};
}
export const parameters=({units,beat,op})=>({mul:units,beat,...(op?{op}:{})});
export function update(state,key,value) {
  const number=Number(value);
  if(key==='units'&&validUnits(value)){
    return {...state,units:number,beat:Math.min(state.beat,schedule(number).length)};
  }
  const cycles=schedule(state.units);
  if(key==='op'&&byId.has(number)){
    const start=cycles.find(stage=>stage.started.some(job=>job.id===number)).beat;
    return {...state,op:number,beat:start};
  }
  if(key==='step'&&[-1,1].includes(number)&&cycles[state.beat+number-1]) return {...state,beat:state.beat+number};
  return state;
}

const mulFill='#a6e6d6',aluFill='#dcd6f7';
const entry={x:202,y:19},exit={x:213,y:238};
const sourceEdges=operations.flatMap(op=>op.deps.length?op.deps.map(id=>[byId.get(id),op]):[[entry,op]]);
const edges=[...sourceEdges,...operations.filter(op=>!successors.get(op.id).length).map(op=>[op,exit])];
const fillFor=op=>op.kind==='mul'?mulFill:aluFill;
const focusStyle='<style>.lecture-op:focus-visible circle{stroke:#9a451c;stroke-width:3.5}</style>';

function graph(state,stage,interactive) {
  const selected=byId.get(state.op);
  const connect=(a,b)=>{
    const length=Math.hypot(b.x-a.x,b.y-a.y);
    const dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
    const edgeRadius=op=>op.id?13.5:1/Math.hypot(dx/22,dy/11);
    const from=edgeRadius(a),to=edgeRadius(b);
    const traced=selected&&(a===selected||b===selected);
    const color=traced?'#914216':ink;
    const tx=b.x-dx*to,ty=b.y-dy*to,bx=tx-dx*6,by=ty-dy*6;
    return '<path d="M'+(a.x+dx*from)+' '+(a.y+dy*from)+'L'+bx+' '+by+'" stroke="'+color+'" stroke-width="'+(traced?2.5:1.25)+'" fill="none"/>'+
      '<path d="M'+tx+' '+ty+'L'+(bx-dy*2.7)+' '+(by+dx*2.7)+'L'+(bx+dy*2.7)+' '+(by-dx*2.7)+'Z" fill="'+color+'"/>';
  };
  const lines=bands.map((beat,i)=>{
    const y=78+i*44;
    return wire('M25 '+y+'H382','#6858a2')+label(8,y-10,''+beat,'font-size="15" fill="#51438c"');
  }).join('');
  const terminals=[entry,exit].map(({x,y})=>
    '<ellipse cx="'+x+'" cy="'+y+'" rx="22" ry="11" fill="#eeeaf2" stroke="'+ink+'"/>'+
    center(x,y+4,'NOP','font-size="11" font-weight="bold"')).join('');
  const nodes=operations.map(op=>{
    const {id,x,y,sign}=op;
    const active=stage.running.some(item=>item.id===id);
    const waiting=stage.waiting.some(item=>item.id===id);
    const chosen=op===selected;
    const status=stage.started.some(item=>item.id===id)?'啟動':active?'持續占用':waiting?'等待':'';
    const attrs=interactive?' class="lecture-op" role="button" tabindex="0" data-view-action="op" data-view-value="'+id+'" aria-pressed="'+chosen+'" aria-label="運算 v'+id+(status?'，'+status:'')+'"':'';
    return '<g'+attrs+'>'+
      '<title>v'+id+(status?' · '+status:'')+'</title>'+
      '<circle cx="'+x+'" cy="'+y+'" r="13.5" fill="'+fillFor(op)+'" stroke="'+(chosen||waiting?'#914216':ink)+'" stroke-width="'+(active||chosen?2.7:1.1)+'"'+(waiting?' stroke-dasharray="3 2"':'')+'/>'+
      center(x,y+5,sign,'font-size="17"')+label(x+16,y+4,'v'+id,'font-size="13" font-weight="'+(chosen||active?'bold':'normal')+'"')+'</g>';
  }).join('');
  const desc='L11 p. 32 reference rows; outlines show the current list-schedule state. Selected operation: '+(selected?'v'+selected.id:'none')+'.';
  const heading=label(8,20,'L11 p. 32 · Reference steps','font-size="12" font-weight="bold"');
  const legend=label(8,268,'Thick: running · Dashed: waiting','font-size="14"');
  const graphic=svg(396,277,desc,(interactive?focusStyle:'')+heading+lines+edges.map(([a,b])=>connect(a,b)).join('')+terminals+nodes+legend);
  return interactive?graphic.replace('role="img"','role="group"'):graphic;
}

function timing(units,cycles,selected,op) {
  const left=61,top=42,width=322,step=width/cycles.length,row=30;
  const lanes=[...Array.from({length:units},(_,i)=>'MUL '+(i+1)),'ALU'];
  const xFor=beat=>left+(beat-1)*step;
  const jobs=cycles.flatMap(stage=>stage.started);
  const height=top+lanes.length*row+14;
  const active=cycles[selected-1].running;
  const boxes=jobs.map(job=>{
    const x=xFor(job.start),y=top+row*(job.kind==='mul'?job.slot-1:units);
    const emphasis=active.includes(job)?2:1;
    return '<rect x="'+(x+1)+'" y="'+(y+4)+'" width="'+(step*job.duration-2)+'" height="22" fill="'+fillFor(job)+'" stroke="'+(job.id===op?'#914216':ink)+'" stroke-width="'+emphasis+'"/>'+
      center(x+step*job.duration/2,y+20,'v'+job.id,'font-size="12" font-weight="bold"');
  }).join('');
  const rows=lanes.map((name,i)=>label(7,top+row*i+20,name,'font-size="13"')+
    wire('M'+left+' '+(top+row*i)+'H'+(left+width),'#a1a8ab')).join('');
  const columns=cycles.map(({beat})=>center(xFor(beat)+step/2,top-8,''+beat,beat===selected?'font-size="14" font-weight="bold"':'font-size="12"')).join('');
  return svg(396,height,'List scheduling by cycle and hardware slot. Highlighted cycle: '+selected,
    label(7,19,'Cycle / resource occupancy','font-size="16" font-weight="bold"')+
    '<rect x="'+xFor(selected)+'" y="22" width="'+step+'" height="'+(height-25)+'" fill="#eee8fa"/>'+
    rows+columns+boxes);
}

function probability(op){
  const selected=byId.get(op);
  const body=['mul','alu'].map((kind,i)=>{
    const top=41+i*87;
    const values=distribution(kind);
    const bars=values.map((q,j)=>{
      const x=77+j*78,h=q*15;
      const included=selected?.kind===kind&&earliest.get(op)<=j+1&&j+1<=latest.get(op);
      return '<rect x="'+x+'" y="'+(top+49-h)+'" width="46" height="'+h+'" fill="'+(kind==='mul'?mulFill:aluFill)+'" stroke="'+(included?'#914216':ink)+'" stroke-width="'+(included?2.5:1)+'"/>'+
        center(x+23,top+42-h,q.toFixed(2),'font-size="14" font-weight="bold"');
    }).join('');
    return label(9,top+36,kind.toUpperCase(),'font-size="14" font-weight="bold"')+bars+
      wire('M63 '+(top+49)+'H378','#81789b');
  }).join('');
  return svg(396,190,'L11 p. 32 unit-delay operation distribution, by control step.',
    label(9,19,'Unit-delay distribution','font-size="16" font-weight="bold"')+body+
    bands.map((beat,i)=>center(100+i*78,187,''+beat,'font-size="14"')).join(''));
}

export function frame(state) {
  const {units,beat,op}=state;
  const cycles=schedule(units),stage=cycles[beat-1];
  const running=stage.running.filter(item=>!stage.started.includes(item));
  const job=cycles.flatMap(item=>item.started).find(item=>item.id===op);
  const note=[
    stage.started.length?names(stage.started)+' 啟動。':'',
    running.length?names(running)+' 繼續占用。':'',
    stage.waiting.length?names(stage.waiting)+' 已就緒，等資源。':''
  ].join('')||'這拍沒有新運算啟動。';
  const readings=[
    {label:'L11 第 28／32 頁',value:'排程：乘法 2 拍。分布：運算皆 1 拍。'}
  ];
  if(job) readings.unshift({label:'v'+op+' · '+laneLabel(job),value:
    '占用 '+job.start+(job.finish>job.start?'–'+job.finish:'')+' 拍，講義可排第 '+earliest.get(op)+'–'+latest.get(op)+' 步'});
  return {
    controls:[
      {key:'units',label:'乘法器數量',value:units,options:[1,2,3].map(value=>({value,label:value+' 顆',name:value+' 顆乘法器'}))},
      {key:'step',label:'教材排程週期',indicator:beat+'／'+cycles.length,options:[
        {value:-1,label:'←',name:'上一拍',disabled:beat===1},{value:1,label:'→',name:'下一拍',disabled:beat===cycles.length}
      ]}
    ],
    views:[
      {id:'lecture-schedule',label:'講義依賴圖',graphic:graph(state,stage,true)},
      {id:'lecture-occupancy',label:'資源綁定與週期',graphic:timing(units,cycles,beat,op)},
      {id:'lecture-distribution',label:'運算分布',graphic:probability(op)}
    ],
    note,readings,
    exports:[
      {label:'匯出依賴圖',name:'l11-'+units+'-mul-cycle-'+beat+'.svg',content:()=>graph(state,stage,false)},
      {label:'匯出週期表',name:'l11-'+units+'-mul-timing.svg',content:()=>timing(units,cycles,beat,op)},
      {label:'匯出運算分布',name:'l11-unit-delay-distribution.svg',content:()=>probability(op)}
    ]
  };
}
