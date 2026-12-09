import {projectState,projectParams,changeProject,ramExport,ramMode,manualRam,decodeRam} from './ram-project-ui.mjs?v=1';
import {marchTrace} from '../../../vlsi-test/circuit-editor/memory-model.mjs?v=ram-project-1';
import {colors,label,svg,wire} from './svg.mjs';

const algorithms=[{value:'march-c',label:'March C−'},{value:'mats-basic',label:'MATS'}];
const faults=[
  {value:'none',label:'正常'},{value:'0',label:'固定 0（SA0）'},{value:'tf-rise',label:'0→1 轉換失敗'},{value:'rise',label:'上升耦合反相'}
];
const addressOptions=[0,1,2,3].map(n=>({value:String(n),label:'A'+n}));
const address=(raw,fallback)=>/^[0-3]$/.test(raw??'')?Number(raw):fallback;
const trace=({algorithm,fault,victim,aggressor,current})=>marchTrace(victim,fault,algorithm,aggressor,current);
function safePair(victim,aggressor){
 return victim===aggressor?(victim===1?0:1):aggressor;
}
const pick=(options,choice)=>options.some(({value})=>value===choice)?choice:options[0].value;
export function initial(params){
  const victim=address(params.get('victim'),2),aggressor=safePair(victim,address(params.get('aggressor'),1));
  const state={algorithm:pick(algorithms,params.get('algorithm')),fault:pick(faults,params.get('fault')),step:0,victim,aggressor,...projectState(params)};
  const step=Number(params.get('step'));
  return {...state,step:Number.isInteger(step)&&trace(state)[step]?step:0};
}
export const parameters=s=>{const {algorithm,fault,step,victim,aggressor}=s;return {algorithm,fault,step,...projectParams(s),
 ...(victim===2?{}:{victim}),...(aggressor===1?{}:{aggressor})};};
export const importProject=decodeRam;
export function update(state,key,value){
  if(key.startsWith('ram-')||key.startsWith('initial-'))return changeProject(state,key,value);
  if(key==='victim'||key==='aggressor'){
    const target=address(String(value),null);
    if(target===null||state[key]===target||(key==='aggressor'&&target===state.victim))return state;
    const next={...state,[key]:target,step:0,last:null};
    next.aggressor=safePair(next.victim,next.aggressor);
    return next;
  }
  if(key==='algorithm'||key==='fault'){
    const next={...state,[key]:pick(key==='algorithm'?algorithms:faults,value),last:null};
    return {...next,step:Math.min(trace(next).length-1,state.step)};
  }
  const steps=trace(state),first=steps.findIndex(s=>s.fail);
  const step=key==='step'?state.step+Number(value):value==='first'?first:steps.length-1;
  return (key==='step'||key==='jump')&&Number.isInteger(step)&&steps[step]?{...state,step}:state;
}
function graphic({algorithm,fault,step,victim,aggressor},current,count){
  const title=(algorithm==='march-c'?'March C−':'MATS')+' · operation '+step+'/'+count;
  const states=current.ram.map((value,i)=>{
    const x=56+94*i,selected=i===current.address;
    return `<rect x="${x-26}" y="77" width="52" height="43" rx="2" fill="${selected&&current.fail?'#f0d4c5':selected?'#c7e7d9':'#f4f0e6'}" stroke="#547369"/>`+
      label(x,107,value,'text-anchor="middle" font-size="22" font-weight="bold"')+
      label(x,67,'A'+i,'text-anchor="middle" font-size="16"');
  }).join('');
  const exp=current.expected===null?'—':current.expected, actual=current.actual===null?'—':current.actual;
  const action=current.op?current.op+' @ A'+current.address:'Awaiting first command';
  const condition={none:'無注入故障','0':'A'+victim+' 固定為 0','tf-rise':'A'+victim+' 無法從 0 寫成 1',rise:'A'+aggressor+' 上升使 A'+victim+' 反相'}[fault];
  return svg(396,222,title,label(12,24,title,'font-size="18" font-weight="bold"')+states+
    label(14,148,action,'font-size="18" font-weight="bold"')+
    label(190,148,'Expected '+exp+' / Actual '+actual,'font-size="15"')+wire('M13 164H381','#ccd7cc')+
    label(14,186,condition,'font-size="16"')+
    label(14,211,current.first?`First failure: ${current.first.step} at A${current.first.address}`:'First failure: —',
      `font-size="17" font-weight="bold" fill="${current.first?colors[1]:colors[0]}"`));
}
export function controllerGraphic(steps,step){
  const current=steps[step];
  const before=steps.slice(1,step).filter(s=>s.expected!==null).length;
  const clock=step+before;
  const read=current.expected!==null;
  const first=current.first;
  const loaded=first?.step===step;
  const center=(x,y,t,size=15)=>label(x,y,t,`text-anchor="middle" font-size="${size}"`);
  const box=(x,y,w,h,t,sub,on=false)=>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${on?'#eddcc9':'#e5eee5'}" stroke="${colors[0]}"/>`+
    center(x+w/2,y+20,t)+center(x+w/2,y+36,sub,12);
  const arrow=(d,x,y)=>wire(d,colors[0])+wire(`M${x-5} ${y-4}l5 4-5 4`,colors[0]);
  const body=box(14,42,132,44,'Sequencer',step?`#${step}: ${current.op} @ A${current.address}`:'Ready')+
    box(254,42,128,44,'RAM',read?`Data = ${current.actual}`:'')+
    arrow('M146 64H254',254,64)+center(200,58,'Command',13)+
    box(14,114,132,44,'Pending read',read?`#${step}, A${current.address}, exp=${current.expected}`:'No read')+
    box(254,114,128,44,'Comparator',!read?'Valid = 0':current.fail?'Mismatch':'Match',current.fail)+
    arrow('M146 136H254',254,136)+center(200,128,'Expected',13)+
    wire('M80 86V114M319 86V114',colors[0])+center(350,103,'Data / valid',12)+
    wire('M319 158V197H285l5 -4m-5 4 5 4',colors[1])+center(348,178,'Fail',13)+
    arrow('M80 158V197H103',103,197)+center(48,184,'Op, addr',12)+
    box(103,175,182,44,'First-error latch',first?`#${first.step} @ A${first.address}${loaded?' · load':' · held'}`:'Empty',Boolean(first))+
    label(14,247,step?(read?`Command CK ${clock} → valid / compare CK ${clock+1}`:`Command CK ${clock} · no compare`):'Read latency: one clock', 'font-size="14"');
  return svg(396,259,'MBIST control and first-error capture',label(14,24,'MBIST control and first-error capture','font-size="17" font-weight="bold"')+body);
}

export function frame(state){
  const {algorithm,fault,step,victim,aggressor}=state,steps=trace(state),last=steps.length-1,current=steps[step];
  const cfg=[
    {kind:'select',key:'fault',label:'RAM 故障',value:fault,options:faults},
    ...(fault!=='none'?[{kind:'select',key:'victim',label:'受害位址',value:String(victim),options:addressOptions}]:[]),
    ...(fault==='rise'?[{kind:'select',key:'aggressor',label:'觸發位址',value:String(aggressor),options:addressOptions.filter(a=>a.value!==String(victim))}]:[])
  ];
  if(state.mode==='manual')return manualRam(state,cfg);
  const initialNote='抽象 4×1 RAM，不使用電路工作台的閘級接線。從目前內容重播；首輪依位址寫入 0。重播不寫回手動內容。'+
   (fault==='rise'?' 觸發 A'+aggressor+' 與受害 A'+victim+' 必須不同；若改受害到同一位址，會另外選一個觸發位址。':'');
  const note=step===0?initialNote:current.fail?
    `A${current.address} 預期 ${current.expected}，讀到 ${current.actual}。`:
    current.flipped?'A'+aggressor+' 從 0 寫成 1，A'+victim+' 的儲存值反相。':
    step===last?`讀寫已完成。首錯${current.first?'保留為第 '+current.first.step+' 步':'未出現'}。`:
    `元素 ${current.phase}：在 A${current.address} 做 ${current.op}。`;
  const image=()=>graphic(state,current,last);
  return {controls:[
    ramMode(state),{kind:'select',key:'algorithm',label:'March 演算法',value:algorithm,options:algorithms},...cfg,
    {key:'step',label:'讀寫操作',indicator:`${step}／${last}`,options:[{value:-1,label:'←',name:'上一步',disabled:!step},{value:1,label:'→',name:'下一步',disabled:step===last}]},
    {key:'jump',label:'快速查看',options:[{value:'first',label:'第一次失敗',disabled:!steps.some(s=>s.fail)},{value:'end',label:'完成'}]}
  ],views:[{id:'memory',label:'RAM 內容與首錯',graphic:image()},{id:'controller',label:'MBIST 接線',graphic:controllerGraphic(steps,step)}],note,acceptImport:true,
  exports:[{label:'當步 SVG',name:`memory-${algorithm}-${step}.svg`,content:image},{label:'控制 SVG',name:'mbist-control.svg',content:()=>controllerGraphic(steps,step)},{label:'軌跡 JSON',name:`memory-${algorithm}-trace.json`,type:'application/json',content:()=>JSON.stringify({state,steps},null,2)+'\n'},ramExport(state)]};
}
