import {colors,label,svg,wire} from './svg.mjs';

const captureTimes=[1.5,3,5.5,6];
const left=92,right=376;
const at=(value,range)=>left+(right-left)*value/range;
const tracks=['A','B','Y (good)','Y (faulty)'];
const valid=(value,list,fallback)=>list.includes(value)?value:fallback;

function sequential({enable,beat}){
  const state=beat?['1','0']:['X','X'];
  return {state,result:state.map(value=>beat&&enable?Number(value):0)};
}
export function delayed({late,capture}){
  const bTime=late?6:0;
  const rise=[Math.max(1,bTime)+1,Math.max(4,bTime)+1];
  return {rise,result:rise.map(time=>Number(capture>=time))};
}
export function initial(params){
  const mode=valid(params.get('mode'),['frames','delay'],'frames');
  return {mode,beat:params.get('beat')==='1'?1:0,enable:params.get('enable')!=='0',
    late:params.get('late')==='1',capture:valid(Number(params.get('capture')),captureTimes,3)};
}
export function parameters({mode,beat,enable,late,capture}){
  return mode==='frames'?{mode,beat,enable:Number(enable)}:{mode,late:Number(late),capture};
}
export function update(state,key,value){
  if(key==='mode'&&['frames','delay'].includes(value)) return {...state,mode:value};
  if(['beat','enable','late'].includes(key)&&['0','1'].includes(value)) return {...state,[key]:key==='beat'?Number(value):value==='1'};
  if(key==='capture'&&captureTimes.includes(Number(value))) return {...state,capture:Number(value)};
  return state;
}
function delayGraphic(state){
  const {late,capture}=state,{rise,result}=delayed(state);
  const range=7, x=time=>at(time,range), ys=[63,99,135,171];
  const points=[1,late?6:null,...rise];
  const title='Launch and capture · '+capture+' ns';
  const body=tracks.map((name,i)=>{
    const y=ys[i],time=points[i],color=i<2?'#4b6576':colors[i-2];
    const path=time===null?`M${left} ${y-16}H${right}`:`M${left} ${y}H${x(time)}v-16H${right}`;
    return label(12,y-3,name,'font-size="15"')+wire(`M${left} ${y}H${right}`,'#c9d4cd')+
      wire(path,color,'style="stroke-width:2.7"');
  }).join('')+
  wire(`M${x(capture)} 36V178`,'#89622f','stroke-dasharray="4 3"')+
  result.map((bit,i)=>`<circle cx="${x(capture)}" cy="${ys[i+2]-16*bit}" r="4" fill="${colors[i]}" stroke="#fbf8f2"/>`).join('')+
  [0,1,2,3,4,5,6,7].map(t=>label(x(t),197,t,'text-anchor="middle"')).join('')+
  label(220,221,'Time after launch (ns)','text-anchor="middle"');
  return svg(396,228,title,label(12,23,title,'font-size="18" font-weight="bold"')+body);
}
function frameGraphic({enable,beat}){
  const title='Time-frame expansion · t = '+beat;
  const fields=[
    {name:'a',values:['1','–']},
    {name:'b',values:['0',enable?'1':'0']},
    {name:'q (good)',values:['X','1']},
    {name:'q (faulty)',values:['X','0']},
    {name:'y (good)',values:['0',enable?'1':'0']},
    {name:'y (faulty)',values:['0','0']}
  ];
  const columns=[200,318];
  const body=`<rect x="${columns[beat]-46}" y="33" width="92" height="181" fill="#e2efe8"/>`+
    columns.map((x,i)=>label(x,54,'t = '+i,'text-anchor="middle" font-weight="bold"')).join('')+
    fields.map(({name,values},i)=>{
      const y=80+24*i;
      return wire(`M13 ${y+5}H378`,'#c3d0c7')+label(12,y,name,'font-size="16"')+
        values.map((value,j)=>label(columns[j],y,value,'text-anchor="middle" font-size="16" font-weight="bold"')).join('');
    }).join('');
  return svg(396,228,title,label(12,23,title,'font-size="18" font-weight="bold"')+body);
}
const choice=(key,label,value,options)=>({key,label,value,options});
export function frame(state){
  const {mode,beat,enable,late,capture}=state, isDelay=mode==='delay';
  const {result}=isDelay?delayed(state):sequential(state);
  const graphic=()=>isDelay?delayGraphic(state):frameGraphic(state);
  const note=isDelay?
    (result[0]!==result[1]?'正常已變 1，故障仍為 0。這次能區分。':
      result[0]?'兩份輸出都已變 1。':'此時兩份輸出都還是 0。'):
    !beat?'第一拍輸出皆為 0。拍末將 q 寫成正常 1、故障 0。':
      enable?'第二拍在寫入前取樣。b=1 讓 q 的差異通過。':'第二拍 b=0。AND 遮住 q 的差異。';
  return {
    controls:[
      {kind:'select',key:'mode',label:'時序教材例',value:mode,options:[{value:'frames',label:'時間框架'},{value:'delay',label:'兩向量延遲測試'}]},
      ...(isDelay?[
        {kind:'select',key:'capture',label:'取樣時刻',value:capture,options:captureTimes.map(value=>({value,label:value+' ns'}))},
        choice('late','旁路 B',String(Number(late)),[{value:'0',label:'B 固定 1'},{value:'1',label:'B 晚到'}])
      ]:[
        choice('beat','時間框架',String(beat),[{value:'0',label:'第一拍'},{value:'1',label:'第二拍'}]),
        choice('enable','第二拍的 b',String(Number(enable)),[{value:'0',label:'b₁=0'},{value:'1',label:'b₁=1'}])
      ])
    ],
    views:[{id:'timing',label:'正常與故障的時序',graphic:graphic()}],
    readings:[{label:'正常 Y／故障 Y',value:result.join('／')}],
    note,
    exports:[{label:'當步 SVG',name:`vlsi-test-${mode}-${isDelay?capture:beat}.svg`,content:graphic},
      {label:'設定 JSON',name:'vlsi-timing-test.json',type:'application/json',content:()=>JSON.stringify(parameters(state),null,2)+'\n'}]
  };
}
