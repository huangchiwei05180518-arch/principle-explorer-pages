import {initial34,share34,update34,binding34} from './memory-ports-34.mjs';
import {binding30,ids30} from './lecture-binding-30.mjs';
import {binding28,binding37,ids28} from './lecture-binding-28.mjs?v=binding-bus-1';
import {binding24to25,ids as ids24to25} from './lecture-binding-24-25.mjs';
import {binding17} from './lecture-binding-17.mjs';
import {ink,label,svg,wire} from './svg.mjs';

const jobs=[
  {id:1,start:0,end:3},{id:6,start:0,end:2},{id:4,start:0,end:7},
  {id:7,start:2,end:6},{id:2,start:3,end:5},{id:3,start:6,end:8},{id:5,start:7,end:8}
];
const schedules=[{id:1,beat:1,formula:'x = a+b',lane:0},{id:2,beat:1,formula:'y = c+d',lane:1},
  {id:3,beat:2,formula:'s = x+y',lane:0},{id:4,beat:2,formula:'t = x−y',lane:1},
  {id:5,beat:3,formula:'z = a+t',lane:0}];
const colors=['#a5dbce','#f0be9e','#c9b9e8'];
const overlap=(a,b)=>Math.max(a.start,b.start)<Math.min(a.end,b.end);
export const intervalEdges=jobs.flatMap((a,i)=>jobs.slice(i+1).flatMap(b=>overlap(a,b)?[[a.id,b.id]]:[]));
const timeEdges=schedules.flatMap((a,i)=>schedules.slice(i+1).flatMap(b=>a.beat===b.beat?[[a.id,b.id]]:[]));
const compatible=schedules.flatMap((a,i)=>schedules.slice(i+1).flatMap(b=>a.beat!==b.beat?[[a.id,b.id]]:[]));
export function allocate(count){
  const free=[],assigned=[];
  for(const item of jobs.slice(0,count)){
    let lane=free.findIndex(end=>end<=item.start);
    if(lane<0) lane=free.length;
    free[lane]=item.end;
    assigned.push({...item,lane});
  }
  return {assigned,lanes:free.length};
}

const nodes10={1:[325,92],2:[267,145],3:[192,158],4:[177,83],5:[252,65],6:[109,47]};
export const edges10=[[1,2],[1,5],[2,3],[2,5],[3,4],[4,5],[4,6]];
const nodes14={1:[85,60],2:[310,60],3:[85,145],4:[310,145],5:[198,103]};
const nodes21={1:[106,53],6:[215,53],7:[106,111],4:[215,111],3:[323,111],2:[215,171],5:[323,171]};
const extent=(value,min,max,fallback)=>Number.isInteger(Number(value))&&Number(value)>=min&&Number(value)<=max?Number(value):fallback;
export function initial(params){
  const extra=Number(params.get('example'));
  if(extra===37)return {example:37,id:ids28.includes(params.get('id'))?params.get('id'):'z1',buses:params.get('buses')==='1'?1:2};
  if(extra===34)return initial34(params);
  if(extra===30)return {example:30,id:ids30.includes(params.get('id'))?params.get('id'):'u'};
  if(extra===28)return {example:28,id:ids28.includes(params.get('id'))?params.get('id'):'z1'};
  if([24,25].includes(extra))return {example:extra,id:ids24to25(extra).includes(params.get('id'))?params.get('id'):'a'};
  const example=Number(params.get('example'))===10?10:params.get('example')==='14'?14:params.get('example')==='17'?17:21;
  return {example,step:extent(params.get('step')??7,0,7,7),
    graph:params.get('graph')==='compat'?'compat':'conflict',id:extent(params.get('id'),1,example===10?6:example===14?5:example===17?11:7,1)};
}
export const parameters=state=>state.example===37?{example:37,id:state.id,buses:state.buses}:state.example===34?share34(state):state.example===30?{example:30,id:state.id}:state.example===28?{example:28,id:state.id}:[24,25].includes(state.example)?{example:state.example,id:state.id}:state.example===17?{example:17,id:state.id}:state.example===10?{example:10,id:state.id}:state.example===14?{example:14,graph:state.graph,id:state.id}:{example:21,step:state.step,id:state.id};
export function update(state,key,value){
  if(key==='example'&&Number(value)===37)return initial(new URLSearchParams('example=37'));
  if(state.example===37&&key==='id')return ids28.includes(String(value))?{...state,id:String(value)}:state;
  if(state.example===37&&key==='buses')return [1,2].includes(Number(value))?{...state,buses:Number(value)}:state;
  if(state.example===37&&key==='example')return initial(new URLSearchParams('example='+String(value)));
  if(key==='example'&&Number(value)===34)return initial34(new URLSearchParams('example=34'));
  if(state.example===34&&key!=='example')return update34(state,key,value);
  if(key==='example'&&state.example===34)state=initial(new URLSearchParams('example='+String(value)));
  if(key==='example'&&Number(value)===30)return {example:30,id:'u'};
  if(key==='id'&&state.example===30)return ids30.includes(String(value))?{...state,id:String(value)}:state;
  if(key==='example'&&state.example===30)state=initial(new URLSearchParams('example='+String(value)));
  if(key==='example'&&Number(value)===28)return {example:28,id:'z1'};
  if(key==='id'&&state.example===28)return ids28.includes(String(value))?{...state,id:String(value)}:state;
  if(key==='example'&&state.example===28)state=initial(new URLSearchParams('example='+String(value)));
  if(key==='example'&&[24,25].includes(Number(value)))return {example:Number(value),id:'a'};
  if(key==='id'&&[24,25].includes(state.example))return ids24to25(state.example).includes(String(value))?{...state,id:String(value)}:state;
  if(key==='example'&&[24,25].includes(state.example))state=initial(new URLSearchParams('example='+String(value)));
  if(key==='example') return {...state,example:Number(value)===10?10:Number(value)===14?14:Number(value)===17?17:21,id:1};
  if(key==='step') return {...state,step:extent(state.step+Number(value),0,7,state.step)};
  if(key==='graph') return {...state,graph:value==='compat'?'compat':'conflict'};
  if(key==='id') return {...state,id:extent(value,1,state.example===10?6:state.example===14?5:state.example===17?11:7,state.id)};
  return state;
}

const center=(x,y,text,extras='')=>label(x,y,text,'text-anchor="middle" '+extras);
const title=text=>label(9,19,text,'font-size="17" font-weight="bold"');
const action=(id,selected,on)=>on?' role="button" tabindex="0" aria-label="運算 '+id+
  '" aria-pressed="'+(id===selected)+'" data-view-action="id" data-view-value="'+id+'"':'';
const wrap=(h,desc,body,interactive)=>svg(396,h,desc,(interactive?'<style>[data-view-action]:focus-visible circle,[data-view-action]:focus-visible rect{stroke:#a34c23;stroke-width:3}</style>':'')+body)
  .replace('role="img"',interactive?'role="group"':'role="img"');
function graph(state,interactive){
  const neutral=state.example===10,original=state.example===14,positions=neutral?nodes10:original?nodes14:nodes21;
  const edges=neutral?edges10:original?(state.graph==='compat'?compatible:timeEdges):intervalEdges;
  const ready=neutral?[]:original?schedules:allocate(state.step).assigned;
  const hues=new Map(ready.map(({id,lane})=>[id,colors[lane]]));
  const wires=edges.map(([a,b])=>{
    const [x,y]=positions[a],[u,v]=positions[b];
    const hot=a===state.id||b===state.id;
    const bend=original&&state.graph==='compat'&&(a===1&&b===4||a===2&&b===3);
    const path=bend?'M'+x+' '+y+'Q198 '+(a===1?58:146)+' '+u+' '+v:'M'+x+' '+y+'L'+u+' '+v;
    return wire(path,hot?'#9b4b21':ink,(neutral?'data-edge="'+a+'-'+b+'" ':'')+(hot?'':'opacity=".68"'));
  }).join('');
  const circles=Object.entries(positions).map(([key,[x,y]])=>{
    const id=Number(key),picked=state.id===id;
    return '<g'+action(id,state.id,interactive)+'><circle cx="'+x+'" cy="'+y+'" r="15" fill="'+(hues.get(id)??'#f5f0e2')+
      '" stroke="'+(picked?'#9b4b21':ink)+'" stroke-width="'+(picked?2.7:1.2)+'"/>'+
      center(x,y+5,id,'font-size="15" font-weight="bold"')+'</g>';
  }).join('');
  const head=neutral?'六點關係圖':original&&state.graph==='compat'?'Compatibility graph':'Conflict graph';
  return wrap(198,head+' · L12 p. '+state.example,title(head+' · L12 p. '+state.example)+wires+circles,interactive);
}
function timeGrid(state,interactive){
  const active=state.id;
  const boxes=schedules.map(({id,beat,formula,lane})=>{
    const x=73+105*(beat-1),y=63+lane*46;
    return '<g'+action(id,active,interactive)+'><rect x="'+x+'" y="'+y+'" width="98" height="35" fill="'+colors[lane]+
      '" stroke="'+ink+'" stroke-width="'+(active===id?2.2:1)+'"/>'+
      center(x+49,y+22,id+': '+formula,'font-size="14" font-weight="bold"')+'</g>';
  }).join('');
  return wrap(165,'Hardware sharing by control step',
    title('ALU sharing · L12 p. 14')+label(10,85,'ALU 1','font-size="14"')+label(10,130,'ALU 2','font-size="14"')+
    [1,2,3].map((t,i)=>center(122+105*i,49,'t'+t,'font-size="15" font-weight="bold"')).join('')+boxes,interactive);
}
function tracks(state,interactive){
  const {assigned}=allocate(state.step);
  const x=value=>59+value*40;
  const draw=({id,start,end},lane,fill)=>{
    const y=55+lane*34;
    return '<g'+action(id,state.id,interactive)+'><rect x="'+(x(start)+1)+'" y="'+y+'" width="'+(x(end)-x(start)-2)+
      '" height="26" fill="'+fill+'" stroke="'+(id===state.id?'#9b4b21':ink)+'" stroke-width="'+(id===state.id?2.5:1)+'"/>'+
      center((x(start)+x(end))/2,y+18,id,'font-size="15" font-weight="bold"')+'</g>';
  };
  const staged=jobs.slice(state.step).map((item,i)=>draw(item,3+i,'#f6efe1')).join('');
  const horizon=55+Math.max(3,3+jobs.length-state.step)*34;
  return wrap(horizon+7,'Left-edge interval coloring, L12 p. 21',
    title('Left-edge allocation · L12 p. 21')+
    Array.from({length:9},(_,i)=>center(x(i),45,i,'font-size="13"')+wire('M'+x(i)+' 50V'+horizon,'#8b9e95','opacity=".45"')).join('')+
    [1,2,3].map((n,i)=>label(7,74+i*34,'R'+n,'font-size="14"')).join('')+
    (state.step<7?label(7,173,'Queue','font-size="13"'):'')+
    assigned.map(item=>draw(item,item.lane,colors[item.lane])).join('')+staged,interactive);
}

export function frame(state){
  const example=state.example,controls=[{key:'example',label:'原例',kind:'select',value:example,options:[
    {value:10,label:'10 六點關係圖'},{value:17,label:'17–18 相依、相容與占用'},{value:21,label:'21 Left-edge'},{value:24,label:'24 多次呼叫'},{value:25,label:'25 條件分支'},{value:28,label:'28 存活與暫存器'},{value:30,label:'30–31 循環存活與衝突'},{value:34,label:'34 記憶體存取與埠'},{value:37,label:'37 匯流排共用'},{value:14,label:'14 衝突與相容'}
  ]}];
  if(example===17)return binding17(state,controls);
  if([24,25].includes(example))return binding24to25(state,controls);
  if(example===28)return binding28(state,controls);
  if(example===30)return binding30(state,controls);
  if(example===37)return binding37(state,controls);
  if(example===34)return binding34(state,controls);
  const diagrams=[{id:'binding-conflict',label:'關係圖',draw:interactive=>graph(state,interactive)}];
  let note;
  if(example===10){
    const neighbors=edges10.flatMap(([a,b])=>a===state.id?[b]:b===state.id?[a]:[]);
    note='節點 '+state.id+' 與 '+neighbors.join('、')+' 相連。';
  }else if(example===14){
    controls.push({key:'graph',label:'圖種類',value:state.graph,options:[{value:'conflict',label:'衝突'},{value:'compat',label:'相容'}]});
    diagrams.push({id:'binding-cycle',label:'綁定排程',draw:interactive=>timeGrid(state,interactive)});
    note='同型、不同拍可共用。衝突只有 1–2、3–4，分配為 ALU1={1,3,5}、ALU2={2,4}。';
  }else{
    controls.push({key:'step',label:'Left-edge 進度',indicator:state.step+'／7',options:[
      {value:-1,label:'←',name:'上一步',disabled:state.step===0},{value:1,label:'→',name:'下一步',disabled:state.step===7}
    ]});
    diagrams.unshift({id:'binding-left-edge',label:'區間與資源列',draw:interactive=>tracks(state,interactive)});
    const now=allocate(state.step).assigned.find(item=>item.id===state.id);
    const job=jobs.find(item=>item.id===state.id);
    note='運算 '+state.id+' 占 ['+job.start+', '+job.end+')。'+(now?'已綁 R'+(now.lane+1)+'。':'仍在佇列。')+
      '比照講義圖，區間端點相接即可共用。'+(state.step===7?'最多同時占用 3 列。':'');
  }
  return {controls,note,views:diagrams.map(({id,label,draw})=>({id,label,graphic:draw(true)})),
   exports:diagrams.map(({id,label,draw})=>({label:'匯出'+label,name:'l12-'+example+'-'+id+'.svg',content:()=>draw(false)}))};
}
