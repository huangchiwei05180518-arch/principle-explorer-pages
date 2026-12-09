import {lfsrCircuit,misrCircuit} from './feedback-diagrams.mjs';
import {parallelMisr} from '../../../vlsi-test/circuit-editor/textbook-models.mjs';
import {colors,label,svg,wire} from './svg.mjs';

const modes=['lfsr','misr','compact','mask'];
const variants={
  lfsr:[['p3','x⁴+x³+1'],['p2','x⁴+x²+1']],
  misr:[['original','講義串流'],['alias','混疊串流'],['flip','只改第 5 拍']],
  compact:[['all','保留三組'],['drop','刪除 P₂']],
  mask:[['raw','保留未知'],['masked','遮掉 X'],['independent','兩組 XOR']]
};
const names=['LFSR 週期','MISR 簽章','樣式壓縮','未知值與遮罩'];
const streams=['010110','010111','010110','011011'];
const changed={original:streams,alias:['110110','010111','010110','101011'],flip:['010110','010111','010110','001011']};

export function lectureLfsr(seed,tap){
  if(!/^[01]{4}$/.test(seed)||![2,3].includes(tap)) throw new RangeError('Expected four bits and a source tap');
  const trace=[seed];
  let current=seed;
  do{
    current=(Number(current[3-tap])^Number(current[3]))+current.slice(0,3);
    trace.push(current);
  }while(current!==seed);
  return trace;
}
const tables={
  lfsr:{p3:lectureLfsr('1000',3),p2:lectureLfsr('1000',2)},
  misr:Object.fromEntries(Object.entries(changed).map(([key,values])=>[key,parallelMisr(values)]))
};
function valid(mode,key){
  return variants[mode].some(([id])=>id===key)?key:variants[mode][0][0];
}
const limit=({mode,variant})=>tables[mode]?.[variant].length-1||0;
export function initial(params){
  const mode=modes.includes(params.get('mode'))?params.get('mode'):'lfsr';
  const state={mode,variant:valid(mode,params.get('variant')),step:0}, step=Number(params.get('step'));
  if(Number.isInteger(step)&&step>=0&&step<=limit(state)) state.step=step;
  return state;
}
export const parameters=state=>state;
export function update(state,key,value){
  if(key==='mode'&&modes.includes(value)) return {mode:value,variant:valid(value,null),step:0};
  if(key==='variant'){
    const variant=valid(state.mode,value);
    return {...state,variant,step:Math.min(state.step,limit({...state,variant}))};
  }
  const step=state.step+Number(value);
  return key==='step'&&[-1,1].includes(Number(value))&&step>=0&&step<=limit(state)?{...state,step}:state;
}
const center=(x,y,t,attrs='')=>label(x,y,t,'text-anchor="middle" '+attrs);
const heading=t=>label(12,24,t,'font-size="18" font-weight="bold"');
const rule=(y)=>wire(`M12 ${y}H382`,'#c9d5cc');
const models={
  lfsr({step,variant}){
    const track=tables.lfsr[variant],q=track[step],tap=variant==='p3'?3:2;
    const next=(Number(q[3-tap])^Number(q[3]));
    return {title:'Type-1 LFSR · Clock '+step,body:lfsrCircuit(q,tap)+rule(145)+
      label(15,171,`Next Q3 = Q${tap} XOR Q0 = ${next}`,'font-size="17"')+
      label(15,201,`Period: ${track.length-1} clocks`,'font-size="17" font-weight="bold"'),
      note:`狀態 ${q}，下一拍由舊 Q${tap} 與 Q0 產生新 Q3。此種子週期 ${track.length-1} 拍。`};
  },
  misr({step,variant}){
    const {q,inputs}=tables.misr[variant][step];
    return {title:'Parallel MISR · Clock '+step,body:misrCircuit(q,inputs)+rule(145)+
      label(15,171,`Input: ${inputs?.join('')??'—'} (I0 to I3)`,'font-size="17"')+
      label(15,201,`${step===6?'Signature':'State'}: ${q.join('')}`,'font-size="17" font-weight="bold"'),
      note:step===6?`右端先讀，六拍後簽章為 ${q.join('')}。`:'以舊 Q3 回授，同拍將四個輸入 XOR 到下一狀態。'};
  },
  compact({variant}){
    const dropped=variant==='drop',count=dropped?2:3,cycles=(count+1)*8+count;
    return {title:'Static pattern compaction',body:[['P1','F1, F2'],['P2','F2'],['P3','F3']].map(([p,f],i)=>
      label(15,60+34*i,p)+label(109,60+34*i,f)+label(267,60+34*i,i===1&&dropped?'Removed':'Kept')).join('')+
      rule(145)+label(15,180,`Data: ${count*8} bits · Scan clocks: ${cycles}`,'font-size="17" font-weight="bold"'),
      note:dropped?'P₁ 已涵蓋 F₂。保留 P₁、P₃，三個故障仍可偵測。':'三組各 8 位。先找只有一組能偵測的故障。'};
  },
  mask({variant}){
    const values={raw:['X','X'],masked:['0','1'],independent:['X, 0','X, 1']}[variant];
    const equation={raw:'r0 XOR r1',masked:'0 XOR r1',independent:'(r0 XOR r1, r1 XOR r2)'}[variant];
    return {title:'Unknown response compaction',body:label(15,61,equation,'font-size="18"')+rule(79)+
      ['Expected','Observed'].map((name,i)=>label(15,112+45*i,name,'font-size="17"')+
        label(168,112+45*i,values[i],'font-size="20" font-weight="bold"')).join(''),
      note:variant==='raw'?'未知的 r₀ 讓兩份 XOR 都變 X。':variant==='masked'?'同時遮掉期望與實測的 r₀，r₁ 差異保留。':'未知 r₀ 污染第一式。第二式仍能看到 r₁ 的翻轉。'};
  }
};
export function frame(state){
  const {mode,variant,step}=state,max=limit(state);
  const {title,body,note}=models[mode](state);
  const graphic=()=>svg(396,218,title,heading(title)+body);
  return {
    controls:[
      {kind:'select',key:'mode',label:'BIST 教材例',value:mode,options:modes.map((value,i)=>({value,label:names[i]}))},
      {kind:'select',key:'variant',label:'比較設定',value:variant,options:variants[mode].map(([value,label])=>({value,label}))},
      ...(max?[{key:'step',label:'更新拍號',indicator:`${step}／${max}`,options:[{value:-1,label:'←',name:'上一拍',disabled:!step},{value:1,label:'→',name:'下一拍',disabled:step===max}]}]:[])
    ],
    views:[{id:'bist',label:title,graphic:graphic()}],note,
    exports:[{label:'當步 SVG',name:`vlsi-${mode}-${variant}-${step}.svg`,content:graphic},
      {label:'重跑資料 JSON',name:`vlsi-${mode}-data.json`,type:'application/json',content:()=>JSON.stringify({...state,trace:tables[mode]?.[variant],streams:mode==='misr'?changed[variant]:undefined},null,2)+'\n'}]
  };
}
