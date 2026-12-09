import {frame,update} from './routing-lesson.mjs';
import {routingURL} from './routing-entry.mjs';
export function mountRoutingLesson(box,{entry,download}){
 const $=id=>document.getElementById('route-lesson-'+id);
 let state=entry??{capacity:1,closed:false,step:0};
 box.insertAdjacentHTML('beforeend',`<div class="bar" aria-label="U7 繞線條件">
  <label>每邊容量 <select id="route-lesson-capacity"><option>1</option><option>2</option><option>3</option></select></label>
  <label>通道 <select id="route-lesson-gate"><option value="open">開口保留</option><option value="closed">封住開口</option></select></label></div>
  <div class="bar"><button type="button" id="route-lesson-prev">上一條</button><span id="route-lesson-step" role="status"></span><button type="button" id="route-lesson-next">下一條</button></div>
  <p id="route-lesson-note" aria-live="polite"></p><div id="route-lesson-figure" class="scroll"></div><p id="route-lesson-reads"></p>
  <div class="bar"><button type="button" id="route-lesson-svg">當步 SVG</button><button type="button" id="route-lesson-compare">前後對照 SVG</button>
  <a id="route-lesson-link">目前步驟連結</a><button type="button" id="route-lesson-copy">複製連結</button></div><p id="route-lesson-status" role="status"></p>`);
 function render(){
  const f=frame(state), {controls:[capacity,gate,step]}=f;
  $('capacity').value=capacity.value;$('gate').value=gate.value;$('step').textContent=step.indicator;
  $('prev').disabled=step.options[0].disabled;$('next').disabled=step.options[1].disabled;
  $('note').textContent=f.note;$('figure').innerHTML=f.views[0].graphic;
  $('reads').textContent=f.readings.map(({label,value})=>label+'：'+value).join(' · ');
  $('link').href=routingURL(state);$('status').textContent='';
 }
 for(const key of ['capacity','gate'])$(key).onchange=e=>{state=update(state,key,e.target.value);render();};
 for(const [key,dir] of [['prev',-1],['next',1]])$(key).onclick=()=>{state=update(state,'step',dir);render();};
 for(const [key,i] of [['svg',0],['compare',1]])$(key).onclick=()=>{const e=frame(state).exports[i];download(e.name,e.content(),'image/svg+xml');};
 $('copy').onclick=async()=>{
  const a=$('link');
  try{await navigator.clipboard.writeText(a.href);$('status').textContent='已複製目前步驟連結。';}
  catch{a.focus();$('status').textContent='請從這個連結複製網址。';}
 };
 return render;
}
