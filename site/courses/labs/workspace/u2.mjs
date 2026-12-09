import {comparison,diagram,opIds,schedulingTrace} from '../u2-resource-scheduling/model.mjs';
import {frame as bindingFrame} from './binding-control.mjs';

export function initial(params) {
  const op=params.get('op'),units=params.get('units')==='2'?2:1;
  const mode=params.get('mode')==='multiply'?'multiply':'add';
  const {jobs,cycles}=schedulingTrace(units,mode);
  const beat=Number(params.get('beat'));
  const stage=cycles[beat-1];
  // Old binding shares include the beat but no selected operation.
  const selected=opIds.includes(op)?op:stage?.running[0]?.id??'A';
  return {units,mode,op:selected,beat:stage?.running.some(job=>job.id===selected)?beat:jobs.get(selected).cycle};
}
export const parameters=({units,mode,op,beat})=>
  mode==='add'?{units,op}:{units,mode,op,beat};
export function update(state,key,value) {
  const {units,mode,op,beat}=state;
  if(key==='units'||key==='mode'||key==='op'){
    const next={units,mode,op,[key]:key==='units'?Number(value):value};
    return {...next,beat:schedulingTrace(next.units,next.mode).jobs.get(next.op).cycle};
  }
  const {cycles}=schedulingTrace(units,mode);
  const target=cycles[beat+Number(value)-1];
  return target?{...state,beat:target.beat,op:target.running.some(job=>job.id===op)?op:target.running[0].id}:state;
}
export function quickSchedule(trace){
  const heading=trace.cycles.map(cycle=>`<th scope="col">第 ${cycle.beat} 拍</th>`).join('');
  const tracks=trace.resources.map(resource=>{
    const cells=trace.cycles.map(cycle=>{
      const op=cycle.running.find(job=>job.kind===resource.kind&&job.unit===resource.unit);
      return op?`<td${op.id==='C'?' class="u2-final-slot"':''}><span>${op.id}</span></td>`:
        '<td><span aria-label="閒置">—</span></td>';
    }).join('');
    return `<tr><th scope="row">加法器 ${resource.unit}</th>${cells}</tr>`;
  }).join('');
  return `<section class="u2-overview"><h2>用幾顆加法器，會差幾拍？</h2>
  <p>A、B 各算一組加法，兩組都算完，C 才能把結果加起來。</p>
  <table class="u2-timeline"><caption>每一拍，哪顆加法器在工作？</caption><thead><tr><th scope="col">資源</th>${heading}</tr></thead><tbody>${tracks}</tbody></table></section>`;
}
export function frame({units,mode,op,beat}) {
  const trace=schedulingTrace(units,mode);
  const {jobs,cycles}=trace;
  const current=jobs.get(op),stage=cycles[beat-1];
  const binding=mode==='add'?bindingFrame({units,beat},trace):null;
  const line=items=>items.map(job=>job.id).join('、');
  const running=stage.running.filter(job=>job.finish===beat);
  const note=stage.continuing.length?
    `${line(stage.continuing)} 仍占用資源。${stage.waiting.length?line(stage.waiting)+' 已就緒，等有空位。':''}${running.length?line(running)+' 拍末寫回。':''}`:
    op==='C'? `A、B 都已寫回。C 這拍讀 RA、RB 並寫 RC。`:
    stage.waiting.length?`${line(stage.waiting)} 已就緒，等同類資源空出。`:
      `${line(stage.started)} 同批啟動。${running.length?line(running)+' 拍末寫回。':'C 等結果。'}`;
  const label=mode==='add'?'加法器':'乘法器';
  return {
    controls:[
      {key:'mode',kind:'select',label:'排程範例',value:mode,options:[
        {value:'add',label:'一拍加法'},{value:'multiply',label:'兩拍乘法＋加法'}
      ]},
      {key:'units',label:label+'數量',value:units,options:[{value:1,label:'1 顆',name:'1 顆 '+label},{value:2,label:'2 顆',name:'2 顆 '+label}]},
      {key:'step',label:'排程週期',indicator:`${beat}／${cycles.length} 拍`,options:[
        {value:-1,label:'←',name:'上一拍',disabled:beat===1},
        {value:1,label:'→',name:'下一拍',disabled:beat===cycles.length}
      ]}
    ],
    quick:binding?{graphic:quickSchedule(trace),note:`C 在第 ${jobs.get('C').finish} 拍算完。`+(units===1?'一顆只能先算 A、再算 B。':'兩顆可以在第 1 拍同時算 A、B。')}:null,
    views:[{id:'schedule',label:'排程與資料路徑',graphic:diagram(units,op,{interactive:true,mode,beat,trace})
      .replace(/data-op="([ABC])"/g,'data-view-action="op" data-view-value="$1"')},
      ...(binding?binding.views.filter(view=>view.id!=='schedule'):[])],
    readings:[{label:'所選運算',value:`${op} · ${current.kind} ${current.unit}`}],
    note:binding?note+' '+binding.note:note+' 兩拍乘法範例只比較排程；控制接線請切回一拍加法。',
    exports:[
      {label:'當步 SVG',actionLabel:'匯出當前 SVG',name:mode==='add'?`u2-${units}-adder-${op}.svg`:`u2-multiply-${units}-${op}-cycle-${beat}.svg`,content:()=>diagram(units,op,{mode,beat,trace})},
      {label:'1／2 顆對照',actionLabel:'匯出 1／2 顆對照',name:mode==='add'?`u2-adder-comparison-${op}.svg`:`u2-multiply-comparison-${op}.svg`,content:()=>comparison(op,mode)},
      ...(binding?.exports??[])
    ]
  };
}
