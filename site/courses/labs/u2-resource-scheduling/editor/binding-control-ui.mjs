import {bindingSchedule} from './binding-schedule.mjs?v=1';
import {bindingWiring} from './binding-wiring.mjs?v=control-wiring-1';
import {bindingTiming} from './binding-timing.mjs?v=control-timing-1';
export function mountControlLedger(host,{onBeat,download}={}){
 const doc=host.ownerDocument,el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 let report=null,beat=1,view='timing',op=null;
 const bar=el('div');bar.className='row';
 const btn=(t,d)=>{const x=el('button',t);x.type='button';x.onclick=()=>draw(beat+d);return x;};
 const prev=btn('上一拍',-1),next=btn('下一拍',1),readout=el('strong');readout.setAttribute('aria-live','polite');
 bar.append(prev,readout,next);
 const focus=el('p'),now=el('div'),map=el('details');map.append(el('summary','本次單元綁定與 SEL 編碼'));
 const mapData=el('div');map.append(mapData);
 const timing=el('div');timing.className='table-scroll binding-timing';
 timing.tabIndex=0;timing.setAttribute('aria-label','SEL 與 WE 時序圖，可橫向捲動');
 const timingFile=el('button','匯出完整時序 SVG');timingFile.type='button';
 timingFile.onclick=()=>{if(report)download?.(bindingTiming(report,{beat,full:true}),'u2-shared-control-timing.svg','image/svg+xml');};
 const views=el('div');views.className='row';views.setAttribute('role','group');views.setAttribute('aria-label','控制圖面');
 const wiring=el('div');wiring.className='table-scroll binding-timing';wiring.tabIndex=0;
 wiring.setAttribute('aria-label','資料路徑圖，可橫向捲動');
 const wiringFile=el('button','匯出本拍接線 SVG');wiringFile.type='button';
 wiringFile.onclick=()=>{if(report)download?.(bindingWiring(report,{beat}),'u2-shared-control-wiring-beat-'+beat+'.svg','image/svg+xml');};
 const timingButton=el('button','SEL／WE 時序');timingButton.type='button';timingButton.onclick=()=>{view='timing';drawFigure();};
 const wiringButton=el('button','資料路徑');wiringButton.type='button';wiringButton.onclick=()=>{view='wiring';drawFigure();};
 const schedule=el('div');schedule.className='table-scroll binding-timing';schedule.tabIndex=0;
 schedule.setAttribute('aria-label','完整排程圖，可橫向捲動');
 const scheduleFile=el('button','匯出完整排程 SVG');scheduleFile.type='button';
 scheduleFile.onclick=()=>{if(report)download?.(bindingSchedule(report,{beat,op,full:true}),'u2-shared-schedule.svg','image/svg+xml');};
 const scheduleButton=el('button','完整排程');scheduleButton.type='button';
 scheduleButton.onclick=()=>{view='schedule';drawFigure();};
 const opChoice=el('select');opChoice.setAttribute('aria-label','排程圖選取運算');
 opChoice.onchange=()=>{
  op=opChoice.value||null;
  const row=report?.steps.find(s=>s.units.some(u=>u.op===op));
  if(row)draw(row.beat);else drawFigure();
 };
 views.append(timingButton,wiringButton,scheduleButton);
 function drawFigure(){
  timingButton.setAttribute('aria-pressed',String(view==='timing'));
  wiringButton.setAttribute('aria-pressed',String(view==='wiring'));
  scheduleButton.setAttribute('aria-pressed',String(view==='schedule'));
  timing.hidden=timingFile.hidden=view!=='timing';wiring.hidden=wiringFile.hidden=view!=='wiring';
  schedule.hidden=scheduleFile.hidden=opChoice.hidden=view!=='schedule';
  if(!report)return;
  if(view==='schedule')schedule.innerHTML=bindingSchedule(report,{beat,op});
  else if(view==='wiring')wiring.innerHTML=bindingWiring(report,{beat});else timing.innerHTML=bindingTiming(report,{beat});
 }
 drawFigure();
 const phase={idle:'閒置',start:'開始',hold:'持續占用'};
 const table=(caption,head,rows)=>{
  const box=el('div');box.className='table-scroll';
  const t=el('table');t.append(el('caption',caption));
  const hr=el('tr'),h=el('thead');for(const k of head){const th=el('th',k);th.scope='col';hr.append(th);}
  h.append(hr);const body=el('tbody');
  for(const row of rows){const tr=el('tr');for(const v of row)tr.append(el('td',v));body.append(tr);}
  t.append(h,body);box.append(t);return box;
 };
 function draw(wanted){
  if(!report)return;
  beat=Math.max(1,Math.min(report.steps.length,wanted));
  const step=report.steps[beat-1];
  readout.textContent='第 '+beat+'／'+report.steps.length+' 拍';
  prev.disabled=beat<=1;next.disabled=beat>=report.steps.length;
  const ops=step.units.filter(u=>u.op!==null).map(u=>u.op);
  focus.textContent=(ops.length?'本拍運算：'+ops.join('、')+'。':'本拍沒有運算。')+
   (step.writeback.length?'拍末寫回 '+step.writeback.map(w=>w.register+' = '+w.value).join('、')+'。':'本拍不寫回。');
  now.replaceChildren(table('目前拍次的單元控制',['單元','運算（狀態）','SEL','讀入','拍末 WE'],
   step.units.map(u=>[u.key,u.op?u.op+'（'+phase[u.phase]+'）':phase.idle,u.sel??'—',u.inputs?.join('、')??'—',
    u.register?'WE_'+u.register+' = '+Number(u.writeEnable):'—'])));
  drawFigure();
  onBeat?.(beat);
 }
 host.append(bar,focus,views,timing,timingFile,wiring,wiringFile,opChoice,schedule,scheduleFile,now,map);
 return {snapshot(){return {beat,op,view};},show(data,start,options={}){
  if(['wiring','timing','schedule'].includes(options.view))view=options.view;
  report=data;
  const ops=[...new Set(data.units.flatMap(u=>u.members.map(m=>m.op)))];
  op=options.op===null?null:ops.includes(options.op)?options.op:ops.includes(op)?op:null;
  const all=el('option','全部運算');all.value='';
  opChoice.replaceChildren(all,...ops.map(id=>{const o=el('option',id);o.value=id;return o;}));
  opChoice.value=op??'';
  mapData.replaceChildren(table('該單元依本次啟動順序分配 SEL',['單元','運算','SEL','輸入'],
   report.units.flatMap(u=>u.members.map(m=>[u.key,m.op,m.select.toString(2).padStart(u.bits,'0'),m.inputs.join('、')]))));
  draw(start??1);
 }};
}
