import runs from './u4-data.mjs';
import {circuit} from './circuit.mjs';
import {pair} from './svg.mjs';
import {waveform,waveSize} from './waveform.mjs';

const voltage=value=>Math.max(0,value).toFixed(3)+' V';
const cases={
  pseudo:{
    title:'Pseudo-NMOS',axis:'Vin (V)',range:1.8,ticks:[0,.6,1.2,1.8],samples:[],signals:['Y'],
    variants:[
      ['pseudo-weak','PMOS 0.25 µm','PMOS 0.25 µm'],
      ['pseudo-medium','PMOS 0.50 µm','PMOS 0.50 µm'],
      ['pseudo-strong','PMOS 1.00 µm','PMOS 1.00 µm']
    ],
    read:result=>[['輸出低電位',voltage(result.low_V)],['靜態電流',result.supply_uA.toFixed(2)+' µA']],
    note:()=> '讀輸入達 1.8 V 時的 Y。上拉 PMOS 越寬，低電位與靜態電流都上升。'
  },
  sharing:{
    title:'Charge sharing',axis:'Time (ns)',range:6,ticks:[0,2,4,6],samples:[4.8],signals:['D','X','A'],
    variants:[['share-floating','無 keeper','No keeper'],['share-keeper','加 keeper','With keeper']],
    read:result=>[['評估段最低 D',voltage(result.min_V)],['4.8 ns 的 D',voltage(result.end_V)]],
    note:id=>id==='share-keeper'?'A 拉高後 D 下沉。keeper 將 D 拉回接近 1.8 V。':
      'A 拉高後 D 與 X 分享電荷。B 始終為低，D 仍會下沉。'
  },
  domino:{
    title:'Two-stage domino',axis:'Time (ns)',range:6,ticks:[0,2,4,6],samples:[1.8,4.8],signals:['D2','A','CLK'],
    variants:[
      ['domino-bare','直連 · A 上升','Direct · A rises'],
      ['domino-buffered','加反相器 · A 上升','Buffered · A rises'],
      ['domino-buffered-idle','加反相器 · A 保持低','Buffered · A stays low']
    ],
    read:result=>[['1.8 ns 的 D2',voltage(result.stage2_before_A_V)],['4.8 ns 的 D2',voltage(result.stage2_after_A_V)]],
    note:id=>id==='domino-bare'?'A 還沒到，D2 已在 1.8 ns 前放電。':
      id==='domino-buffered'?'A 尚未到達時 D2 維持高電位，等 A 拉高後才放電。':'A 保持低電位，D2 在評估期間維持高電位。'
  }
};
const caseNames={pseudo:'Pseudo-NMOS',sharing:'電荷分享',domino:'兩級 Domino'};

export function initial(params) {
  const requested=params.get('case');
  const caseId=Object.hasOwn(cases,requested)?requested:'pseudo';
  const variant=params.get('run');
  const runId=cases[caseId].variants.some(([id])=>id===variant)?variant:cases[caseId].variants[0][0];
  return {caseId,runId,visited:{[caseId]:runId}};
}
export const parameters=state=>({case:state.caseId,run:state.runId});
export function update(state,key,value) {
  if(key==='run'){
    return {...state,runId:value,visited:{...state.visited,[state.caseId]:value}};
  }
  return {...state,caseId:value,runId:state.visited[value]??cases[value].variants[0][0]};
}

export function frame({caseId,runId}){
  const spec=cases[caseId], [first,second]=spec.variants;
  const run=runs[runId],name=spec.variants.find(([id])=>id===runId)[2];
  const wave=waveform(spec,{...run,label:name}), drawing=circuit(caseId,run.deck);
  const compare=[first,runId===first[0]?second:spec.variants.find(([id])=>id===runId)];
  return {
    controls:[
      {kind:'select',key:'case',label:'組合電路案例',value:caseId,options:Object.entries(caseNames).map(([value,label])=>({value,label}))},
      {kind:'select',key:'run',label:'比較條件',value:runId,options:spec.variants.map(([value,label])=>({value,label}))}
    ],
    views:[{id:'waveform',label:'波形',graphic:wave},{id:'circuit',label:'關鍵電路',graphic:drawing}],
    readings:spec.read(run.metrics).map(([label,value])=>({label,value})),
    note:spec.note(runId)+'（預跑 SPICE）',
    exports:[
      {label:'波形 SVG',name:runId+'-waveform.svg',content:()=>wave},
      {label:'電路 SVG',name:runId+'-circuit.svg',content:()=>drawing},
      {label:'波形對照',name:caseId+'-comparison.svg',content:()=>pair(spec.title,compare.map(([id,,label])=>
        ({name:label,figure:waveform(spec,{...runs[id],label})})),waveSize.width,waveSize.height)},
      {label:'下載網表',name:runId+'.cir',type:'text/plain',content:()=>run.deck}
    ]
  };
}
