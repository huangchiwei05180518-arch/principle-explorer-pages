import {buildDCSweep,readDCSweep,sweepCsv,sweepSvg} from './dc-sweep.mjs?v=u7-4bit-1';
import {runDeck} from '../cmos/spice-session.mjs';

export function mountDCSweep(host,getProject,download,{result=host,onShow=()=>{}}={}){
 const q=s=>host.querySelector(s)??result.querySelector(s);
 const input=q('[data-dc="input"]'), output=q('[data-dc="output"]'), step=q('[data-dc="step"]');
 const plot=q('[data-dc="plot"]'), status=q('[data-dc="status"]'), metrics=q('[data-dc="metrics"]');
 const run=q('[data-dc="run"]'), files=q('[data-dc="files"]');
 let revision=0;
 function invalidate(){
  revision++;run.disabled=false;plot.replaceChildren();metrics.textContent='';files.hidden=true;
  status.textContent='請執行目前設定。';
 }
 function refresh(){
  const p=getProject();
  for(const [sel,kind] of [[input,'INPUT'],[output,'OUTPUT']]){
   const prev=sel.value;
   sel.replaceChildren(...p.nodes.filter(n=>n.type===kind).map(n=>new Option(n.name,n.id)));
   if([...sel.options].some(o=>o.value===prev))sel.value=prev;
  }
 }
 for(const it of [input,output,step])it.onchange=invalidate;
 run.onclick=async()=>{
  onShow();
  const id=++revision;run.disabled=true;plot.replaceChildren();metrics.textContent='';files.hidden=true;
  status.textContent='正在執行 ngspice…';
  try{
   const project=structuredClone(getProject());
   const plan=buildDCSweep(project,{input:input.value,output:output.value,step:Number(step.value)});
   const data=readDCSweep(await runDeck(plan.deck),plan);
   if(id!==revision)return;
   const graph=sweepSvg(data);
   plot.innerHTML=graph;
   const fixed=plan.fixed.length?'；固定 '+plan.fixed.map(s=>s.name+'='+s.volts+' V').join('、'):'';
   status.textContent=data.x.length+' 點 · ngspice DC · '+plan.input.name+' → '+plan.output.name+fixed;
   const fmt=v=>v.toFixed(4)+' V';
   const limits='輸出端點：輸入 0 V 時 '+fmt(data.y[0])+'；輸入 1.8 V 時 '+fmt(data.y.at(-1))+'。';
   const m=data.metrics;
   metrics.textContent=limits+(m?' VIL '+fmt(m.l.x)+' · VIH '+fmt(m.h.x)+' · VOL '+fmt(m.h.y)+' · VOH '+fmt(m.l.y)+' · VM '+fmt(m.m.x)+' · NML '+fmt(m.nml)+' · NMH '+fmt(m.nmh)+'。':' 這條曲線不符合反相轉移條件，不列噪聲容限。');
   const cfg={project,input:plan.input.id,output:plan.output.id,step:plan.step,analysis:'dc'};
   const payload={csv:['samples.csv',sweepCsv(data),'text/csv'],svg:['plot.svg',graph,'image/svg+xml'],deck:['model.cir',plan.deck,'text/plain'],json:['case.json',JSON.stringify(cfg,null,2)+'\n','application/json']};
   for(const [key,part] of Object.entries(payload))q('[data-dc="'+key+'"]').onclick=()=>download('circuit-dc-'+part[0],part[1],part[2]);
   files.hidden=false;
  }catch(e){if(id===revision)status.textContent=e.message||'模擬失敗。';}
  finally{if(id===revision)run.disabled=false;}
 };
 return {invalidate,refresh,open(wanted){host.open=true;onShow();if(['0.0005','0.001'].includes(wanted))step.value=wanted;}};
}
