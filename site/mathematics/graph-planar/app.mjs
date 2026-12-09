import {picture} from './model.mjs';
const by=id=>document.getElementById(id),ui=by('plane-ui'),form=by('draw-form'),fForm=by('count-form'),map=by('plane-map'),notice=by('draw-note'),step=by('count-step'),face=by('face-note'),edit=by('edit-step'),switcher=by('edit-edge'),ledger=by('ledger'),guesses=[...form.querySelectorAll('input')],counts=[...fForm.querySelectorAll('input')];
let frame=0,version=0,cut=false,stage='cross';
const picked=arr=>arr.find(x=>x.checked)?.value||'';
const show=(t,marked=false)=>{map.innerHTML=picture(t,marked,marked&&cut);const note=t===0?'初稿：黃底的 D 會移動，六條邊都在。':t<1?'D 正在換位置，不能在過渡幀數面。':marked?(cut?'目前已拿掉 AD：五條邊；面 1 是合併的區域，面 2 與外側保留。':'目前六條邊都在：內面標 1、2、3，外側另計一面。'):'重畫後六條邊都在，尚未標面。';const label=by('map-label');if(label.textContent!==note)label.textContent=note;};
function wipeCount(){cut=false;face.textContent='';edit.hidden=true;ledger.textContent='';switcher.textContent='拿掉 AD';}
function reset(clearGuess=true){version++;if(frame)cancelAnimationFrame(frame);frame=0;stage='cross';if(clearGuess)guesses.forEach(x=>x.checked=false);counts.forEach(x=>x.checked=false);notice.textContent='';step.hidden=true;wipeCount();show(0);}
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
function finish(g){stage='flat';frame=0;show(1);step.hidden=false;notice.textContent=(g==='yes'?'預測正確。':'這次要修正預測。')+'重畫時只改 D 的位置。它仍接 A、B、C，六條原邊全都保留；交叉消失。';}
form.addEventListener('submit',ev=>{ev.preventDefault();const g=picked(guesses);if(!g){notice.textContent='請先選擇能不能重畫。';guesses[0].focus();return;}reset(false);const own=version;stage='moving';notice.textContent='D 正在移動；換位置途中不計面。';if(motion.matches){finish(g);return;}let start=null;function tick(now){if(own!==version)return;if(start===null)start=now;const s=Math.min(1,(now-start)/760);if(s>=1||motion.matches){finish(g);return;}show(s*s*(3-2*s));frame=requestAnimationFrame(tick);}frame=requestAnimationFrame(tick);});
guesses.forEach(r=>r.addEventListener('change',()=>reset(false)));by('start-over').addEventListener('click',()=>{reset();guesses[0].focus();});
counts.forEach(r=>r.addEventListener('change',()=>{if(stage!=='flat')return;wipeCount();show(1);}));
function account(){show(1,true);switcher.textContent=cut?'放回 AD':'拿掉 AD';ledger.textContent=cut?'拿掉 AD：兩面合一。4 個頂點、5 條邊、3 個面；4 − 5 + 3 = 2。':'六條邊都在：4 個頂點、6 條邊、4 個面；4 − 6 + 4 = 2。';}
fForm.addEventListener('submit',ev=>{ev.preventDefault();if(stage!=='flat')return;const n=picked(counts);if(!n){face.textContent='先選擇面數，再核對。';counts[0].focus();return;}cut=false;face.textContent=(n==='4'?'預測正確。':n==='3'?'內部有 3 個，還要算外側。':'原先的叉不是頂點，應看現在的無交叉圖。')+'未刪邊時，三個內部區域和一個外側面共 4 面。';edit.hidden=false;account();});
switcher.addEventListener('click',()=>{if(stage!=='flat'||edit.hidden)return;cut=!cut;account();});reset();ui.hidden=false;by('paper-start').hidden=true;
