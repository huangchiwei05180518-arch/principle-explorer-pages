import {boundaryCircuit,scanCircuit,scanWaveform} from './scan-diagrams.mjs';
import {colors,label,svg,wire} from './svg.mjs';

const steps=[
  {label:'載入 1',en:1,si:1},
  {label:'載入 2',en:1,si:0},
  {label:'擷取',en:0,si:null},
  {label:'掃出 1',en:1,si:0},
  {label:'掃出 2',en:1,si:0}
];
const titles=['Shift in 1','Shift in 0','Capture','Shift out 1','Shift out 2'];
function advance(q,{en,si},fault){
  return en?[si,q[0]]:[fault?0:q[1],q[0]];
}
export function scanTrace(fault){
  let good=['X','X'],faulty=['X','X'];
  return steps.map(({label,en,si})=>{
    const operation={label,en,si};
    const out=en?[good[1],faulty[1]]:null;
    good=advance(good,operation,false);
    faulty=advance(faulty,operation,fault);
    return {...operation,good,faulty,out};
  });
}
const stages=['Preload bits','Enable EXTEST','Capture pins'];
export function initial(params){
  const mode=params.get('mode')==='boundary'?'boundary':'scan';
  const step=Number(params.get('step')),limit=mode==='scan'?steps.length:stages.length;
  return {mode,step:Number.isInteger(step)&&step>=0&&step<limit?step:0,
    fault:params.get('fault')!=='0',bit:params.get('bit')==='0'?0:1};
}
export function parameters({mode,step,fault,bit}){
  return mode==='scan'?{mode,step,fault:Number(fault)}:{mode,step,fault:Number(fault),bit};
}
export function update(state,key,value){
  if(key==='mode'&&['scan','boundary'].includes(value)) return {...state,mode:value,step:0};
  if(key==='fault'&&['0','1'].includes(value)) return {...state,fault:value==='1'};
  if(key==='bit'&&['0','1'].includes(value)) return {...state,bit:Number(value)};
  if(key==='step'){
    const step=state.step+Number(value),limit=state.mode==='scan'?steps.length:stages.length;
    if(Number.isInteger(step)&&step>=0&&step<limit) return {...state,step};
  }
  return state;
}
const box=(x,y,width,height,fill)=>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="3" stroke="#456960" fill="${fill}"/>`;
const center=(x,y,text,size=16)=>label(x,y,text,`text-anchor="middle" font-size="${size}"`);
function scanGraphic(step,{en,si,good,faulty,out}){
  const title=titles[step],active=colors[0],muted='#a7b5ae';
  const body=wire('M34 102H98m-7-4 7 4-7 4M158 102H234m-7-4 7 4-7 4M294 102H360m-7-4 7 4-7 4',
      en?active:muted,'style="stroke-width:2.25"')+
    (en?'':center(128,53,'D1 = Q2')+center(264,53,'D2 = Q1'))+
    wire('M128 61V78m-4-6 4 6 4-6M264 61V78m-4-6 4 6 4-6',
      en?muted:active,'style="stroke-width:2.25"')+
    center(32,83,'SI')+center(361,83,'SO')+
    box(98,80,60,45,'#e0efe8')+box(234,80,60,45,'#e0efe8')+
    center(128,107,'Q1')+center(264,107,'Q2')+
    center(32,129,si??'—')+center(361,129,out?.join('/')??'—')+
    label(13,160,'Good','font-size="16"')+label(13,193,'Faulty','font-size="16"')+
    good.map((v,i)=>center(i?264:128,160,v,20)).join('')+
    faulty.map((v,i)=>center(i?264:128,193,v,20)).join('');
  return svg(396,210,title,label(12,24,title+' · SE='+en,'font-size="19" font-weight="bold"')+body);
}
function boundaryGraphic({step,fault,bit}){
  const received=fault?0:bit;
  const data=step===0?'—':String(bit), seen=step<2?'—':String(received);
  const body=box(20,58,105,90,'#eef2e8')+box(272,58,105,90,'#eef2e8')+
    center(73,88,'Device A')+center(326,88,'Device B')+
    center(73,126,data,24)+center(326,126,seen,24)+
    wire('M125 103H272m-9-5 9 5-9 5',step?colors[0]:'#a7b5ae','style="stroke-width:3"')+
    center(198,89,'Board net')+center(198,182,step===0?'Preloaded bit: '+bit:step===1?'Driver updated':'Expected '+bit+' · Observed '+received,17);
  return svg(396,210,stages[step],label(12,24,stages[step],'font-size="19" font-weight="bold"')+body);
}
export function frame(state){
  const {mode,step,fault,bit}=state,scan=mode==='scan';
  const context=scan?scanTrace(fault)[step]:null,last=(scan?steps:stages).length-1;
  const note=scan?[
    '先送入 1。舊 Q₁ 同時移到 Q₂。','再送入 0，兩級現在是 01。','擷取在 SE=0 進行，故障只影響功能 D 腳。',
    '第一次掃出的是舊 Q₂，兩份都為 0。',fault?'第二次掃出舊 Q₁，正常 1／故障 0。':'第二次掃出舊 Q₁，兩份都為 1。'
  ][step]:['預載到鎖存器，板線仍由功能路徑驅動。','更新指令讓 EXTEST 接手板線，等訊號穩定。',fault&&bit?'接收端讀到 0，和預期 1 不符。':'接收端的讀值與預期相同。'][step];
  const graphic=()=>scan?scanGraphic(step,context):boundaryGraphic(state);
  const trace=scan?scanTrace(fault):null;
  return {
    controls:[
      {kind:'select',key:'mode',label:'掃描教材例',value:mode,options:[{value:'scan',label:'兩級內部 Scan'},{value:'boundary',label:'邊界掃描 EXTEST'}]},
      {key:'fault',label:'故障模型',value:String(Number(fault)),options:[{value:'0',label:'正常'},{value:'1',label:'SA0'}]},
      ...(!scan?[{key:'bit',label:'板線驅動資料',value:String(bit),options:[{value:'0',label:'送 0'},{value:'1',label:'送 1'}]}]:[]),
      {key:'step',label:'掃描步進',indicator:`${step+1}／${last+1}`,options:[{value:-1,label:'←',name:'上一步',disabled:step===0},{value:1,label:'→',name:'下一步',disabled:step===last}]}
    ],
    views:[{id:'scan',label:'當步狀態',graphic:graphic()},...(trace?[{id:'circuit',label:'MUX 與 FF',graphic:scanCircuit(context.en)},{id:'timing',label:'五拍波形',graphic:scanWaveform(trace,step)}]:[{id:'tap',label:'TAP 與邊界接線',graphic:boundaryCircuit(step)}])],note,
    exports:[{label:'當步 SVG',name:`vlsi-${mode}-${step+1}.svg`,content:graphic},...(trace?[{label:'接線 SVG',name:'scan-circuit.svg',content:()=>scanCircuit(context.en)},{label:'波形 SVG',name:'scan-waveform.svg',content:()=>scanWaveform(trace,step)},{label:'軌跡 JSON',name:'scan-trace.json',type:'application/json',content:()=>JSON.stringify({fault,trace},null,2)}]:[{label:'TAP 接線 SVG',name:'boundary-scan-circuit.svg',content:()=>boundaryCircuit(step)}])]
  };
}
