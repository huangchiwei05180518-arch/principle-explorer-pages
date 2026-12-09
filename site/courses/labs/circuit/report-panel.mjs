import {frame,update} from './flow-lesson.mjs';
import {flowURL} from './flow-entry.mjs';
import {timingMargin,summarizeGrid} from './physical-report.mjs';
import {escape as x} from '../../../vlsi-test/circuit-editor/schematic.mjs';

export function gridReport(result){
 const {placement:p,routing:r}=summarizeGrid(result);
 const rows=[
  ['重疊對數',p.before.overlap+' → '+p.after.overlap],['佔用障礙格',p.before.forbidden+' → '+p.after.forbidden],
  ['估算線長（HPWL）',p.before.hpwl+' → '+p.after.hpwl+' 格'],['元件位移',p.moved+' 件／共 '+p.displacement+' 格'],
  ['路徑段數',r.wirelength+' 段'],['每段容量',r.capacity],
  ['未通接收腳',r.unrouted+' 個'],['超容量',r.overflowEdges+' 段／共超出 '+r.overflowUnits+' 單位']
 ];
 return '<table><caption>目前電路的格點報告</caption><tbody>'+rows.map(([k,v])=>'<tr><th scope="row">'+x(k)+'</th><td>'+x(v)+'</td></tr>').join('')+'</tbody></table>'+
 (r.disconnected.length?'<details><summary>未通接收腳明細</summary><ul>'+r.disconnected.map(k=>'<li>'+x(k.driver+' → '+k.receiver+'／'+k.port)+'</li>').join('')+'</ul></details>':'')+
 '<p>這些是格點資料，不是實際時序、功耗或晶片面積。</p>';
}
export function mountFlowLesson(box,{entry,download}){
 const $=id=>document.getElementById('flow-'+id);
 let state=entry??{mode:'compare',alt:false};
 const inputs=[['period','時鐘週期',250],['skew','時鐘偏移（到達端減出發端）',15],
  ['setup','Setup 要求',30],['hold','Hold 要求',20],['dmax','最長資料延遲',230],['dmin','最短資料延遲',28]];
 box.insertAdjacentHTML('beforeend',`<div class="bar">
  <label>教學報告案例 <select id="flow-mode"><option value="compare">比較兩種進位</option><option value="hold">修正短路徑</option></select></label>
  <label>對照報告 <select id="flow-alt"></select></label></div>
  <p id="flow-note" aria-live="polite"></p><div id="flow-figure" class="scroll"></div>
  <div class="bar"><button type="button" id="flow-svg">當步 SVG</button><button type="button" id="flow-json">報告 JSON</button>
  <a id="flow-link">目前報告連結</a><button type="button" id="flow-copy">複製連結</button></div><p id="flow-status" role="status"></p>
  <details><summary>用自己的時序數值比較</summary>
  <p>輸入已知的延遲與時鐘條件（ps）。只算這對暫存器的餘裕，不會從左側接線或格點估算延遲。</p>
  <form id="flow-form" class="bar">${inputs.map(([key,label,v])=>'<label>'+label+' <input name="'+key+'" type="number" step="any" required value="'+v+'"></label>').join('')}
  <button type="submit">計算餘裕</button></form><p id="flow-custom" role="status"></p></details>`);
 function refresh(){
  const f=frame(state);$('mode').value=state.mode;
  $('alt').replaceChildren(...f.controls[1].options.map(o=>new Option(o.label,o.value)));
  $('alt').value=String(Number(state.alt));
  $('note').textContent=f.note;$('figure').innerHTML=f.views[0].graphic;
  $('link').href=flowURL(state);$('status').textContent='';
 }
 for(const key of ['mode','alt'])$(key).onchange=e=>{state=update(state,key,e.target.value);refresh();};
 for(const [key,i,mime] of [['svg',0,'image/svg+xml'],['json',1,'application/json']])$(key).onclick=()=>{
  const e=frame(state).exports[i];download(e.name,e.content(),mime);
 };
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('link').href);$('status').textContent='已複製目前報告連結。';}
  catch{$('link').focus();$('status').textContent='請從這個連結複製網址。';}
 };
 const fmt=n=>(n>0?'+':'')+Number(n.toFixed(3))+' ps';
 let prior=null;
 $('form').onsubmit=e=>{
  e.preventDefault();
  const vals=Object.fromEntries(Array.from(new FormData(e.currentTarget),([k,v])=>[k,v.trim()===''?NaN:Number(v)]));
  try{
   const cur=timingMargin(vals);
   $('custom').textContent='Setup '+fmt(cur.setup)+'；Hold '+fmt(cur.hold)+'。'+
    (prior?' 相較上次：Setup '+fmt(cur.setup-prior.setup)+'、Hold '+fmt(cur.hold-prior.hold)+'。':'');
   prior=cur;
  }catch(err){$('custom').textContent=err.message;}
 };
 return refresh;
}
