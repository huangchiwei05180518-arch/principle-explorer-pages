(()=>{
'use strict';
const $=id=>document.getElementById(id),svgNS='http://www.w3.org/2000/svg',trace=document.querySelector('.traces'),exit=$('exit-pick'),say=$('trace-feedback'),ctrl=$('trace-tools'),step=$('step'),retry=$('repeat'),layers=[0,1,2].map(n=>$('seg'+n)),ends=['P 的主幹先沿上帶一列向上，在頂端回折，沿相鄰列往下。','仍沿同一條主幹，離開上帶，經帶間彎曲區到下帶。','沿下帶第 7 列到 Y。X 和 Z 都接在別的主幹上。'];
let shown=0;
function clearTrace(){shown=0;trace.replaceChildren();say.textContent='';step.hidden=false;ctrl.hidden=true;}
function paint(){if(!exit.value||shown>=3)return;for(const p of trace.children)p.classList.remove('drawing');const p=document.createElementNS(svgNS,'path');p.setAttribute('d',layers[shown].getAttribute('d'));p.setAttribute('pathLength','1');p.classList.add('drawing');trace.append(p);shown++;say.textContent=(shown===1?'已記下你選的 '+exit.value+'。':'')+'第 '+shown+'/3 段：'+ends[shown-1]+(shown===3?(exit.value==='Y'?' 你的出口判斷吻合。':' 對照你原選的 '+exit.value+'：不要在帶間換線。'):'');step.hidden=shown===3;if(shown===3)retry.focus();}
clearTrace();$('trace-form').hidden=false;exit.addEventListener('change',clearTrace);
$('trace-form').addEventListener('submit',e=>{e.preventDefault();clearTrace();if(!exit.value){exit.focus();return;}ctrl.hidden=false;paint();});
step.addEventListener('click',paint);retry.addEventListener('click',()=>{exit.value='';clearTrace();exit.focus();});
const sample=$('sample'),pair=$('pair'),feedback=$('portion-feedback'),bars=$('bars');
function calc(k){const density=k==='b'?.950:.910,a=.870,c=.998,vol=(density-a)/(c-a),w=c*vol/density;return {density,vol,w,mass:c*vol*100};}
const pct=f=>(100*f).toFixed(2)+'%';function hideBars(){feedback.textContent='';bars.hidden=true;for(const id of ['v','w']){$(id+'-bar').style.width='0%';$(id+'-label').textContent=id==='v'?'體積占比':'質量占比';}}
function choices(){const {vol,w}=calc(sample.value);const V=pct(vol),W=pct(w);const list=[['','先選兩個百分比'],['swapped',W+'；'+V],['same',V+'；'+V],['correct',V+'；'+W]];pair.replaceChildren(...list.map(([v,l])=>{const o=document.createElement('option');o.value=v;o.textContent=l;return o;}));pair.value='';hideBars();}
$('portion-form').hidden=false;choices();sample.addEventListener('change',choices);pair.addEventListener('change',hideBars);
$('portion-form').addEventListener('submit',e=>{e.preventDefault();if(!pair.value){hideBars();pair.focus();return;}const {density,vol,w,mass}=calc(sample.value);feedback.textContent=(pair.value==='correct'?'兩本帳都對。':pair.value==='swapped'?'你交換了分母；先看體積，再看質量。':'不能把同一數字填入兩欄。')+'這 100 cm³ 中有 '+(vol*100).toFixed(2)+' cm³ 晶相，重約 '+Number(mass.toFixed(4))+' g；試片共 '+(density*100).toFixed(1)+' g。';
 for(const [id,f,what] of [['v',vol,'體積占比'],['w',w,'質量占比']]){$(id+'-bar').style.width=pct(f);$(id+'-label').textContent=what+' '+pct(f);}bars.hidden=false;});
})();
