/* The base points and destination sites are the ones drawn in each SVG. */
(()=>{'use strict';
const $=id=>document.getElementById(id),wide=$('wide'),near=$('near-pick'),guess=$('guess'),move=$('move'),note=$('near-msg'),out=$('out'),wf=$('wide-form'),nf=$('near-form');
const maps=Array.from(document.querySelectorAll('.map svg')).map(svg=>{
 const sites=Array.from(svg.querySelectorAll('[data-site]'),p=>[+p.getAttribute('cx'),+p.getAttribute('cy')]);
 const base=Array.from(svg.querySelectorAll('.seeds rect'),p=>[+p.getAttribute('x')+Number(p.getAttribute('width'))/2,+p.getAttribute('y')+Number(p.getAttribute('height'))/2]);
 return {svg,sites,base,trace:svg.querySelector('.trace')};
});
function clearTrace(){for(const m of maps)m.trace.replaceChildren();out.textContent='';$('view-overlay').hidden=true;}
const frame=$('maps'),task=$('translate-task'),caption=$('scale-caption');
const scales=['near','center','map'],buttons=scales.map(k=>$('scale-'+k));
const captionFor={near:'近看：每區只畫出一個 Si 和它的四個氧，紫色括線圈住 Si。',center:'只留中心：氧與鍵從圖上淡去；括線內仍是剛才那顆 Si。',map:'拉遠：在兩張 36 點圖中找紫色括線。這一點對應剛才那顆 Si；其他深色點也是矽中心。'};
const descriptions=['甲','乙'].map((k,i)=>({el:$('desc-'+k),sample:k,xy:i?'146, 74':'179, 81'}));
function setScale(k){
 frame.dataset.scale=k;for(const m of maps)m.svg.dataset.scale=k;task.hidden=k!=='map';
 buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(scales[i]===k)));
 caption.textContent=captionFor[k];
 for(const {el,sample,xy} of descriptions)el.textContent=sample+'區：'+(k==='near'?'紫色括線內是一個 Si，可見四個氧與鍵。':k==='center'?'只畫紫色括線與其中的 Si；氧和鍵省略。':'共有 36 個矽中心，紫色括線標出近照對應的矽，在 ('+xy+')。三個藍框才是平移起點，可在圖下展開座標。');
 if(k!=='map')clearGuess();
}
buttons.forEach((btn,i)=>btn.addEventListener('click',()=>setScale(scales[i])));
const still=$('still-frames');
function motionPreference(){for(const m of maps)m.svg.dataset.motion=still.checked?'still':'auto';}
still.addEventListener('change',motionPreference);motionPreference();
$('scale-controls').hidden=false;
function invalidate(){setScale('near');wide.open=false;wide.hidden=true;note.textContent='';guess.value='';move.value='right';clearTrace();}
nf.hidden=false;wf.hidden=false;invalidate();near.addEventListener('change',invalidate);
nf.addEventListener('submit',e=>{e.preventDefault();if(!near.value){invalidate();near.focus();return;}
 note.textContent=(near.value==='open'?'有依據。':'再區分觀察尺度。')+'兩個中心各有四個氧。這項證據沒有告訴我們再往外數十個位置如何排列。';
 wide.hidden=false;wide.open=true;$('inspect').focus();});
function clearGuess(){guess.value='';clearTrace();}
move.addEventListener('change',clearGuess);guess.addEventListener('change',clearTrace);
wf.addEventListener('submit',e=>{e.preventDefault();if(wide.hidden||frame.dataset.scale!=='map')return;clearTrace();if(!guess.value){guess.focus();return;}
 const [dx,dy]=move.value==='right'?[68,0]:[0,-44];const counts=maps.map(m=>{let n=0;const rings=m.base.map(([x,y])=>{const xx=x+dx,yy=y+dy;
 if(m.sites.some(([sx,sy])=>sx===xx&&sy===yy))n++;const c=document.createElementNS('http://www.w3.org/2000/svg','circle');for(const [k,v] of Object.entries({cx:xx,cy:yy,r:7}))c.setAttribute(k,String(v));return c;});m.trace.replaceChildren(...rings);return n;});
 $('view-overlay').hidden=false;const key=counts[0]===3?(counts[1]===3?'both':'a'):(counts[1]===3?'b':'neither');
 out.textContent=(guess.value===key?'預測符合。':'對照橘圈再看。')+(dx?'向右 68':'向上 44')+' 圖格：甲有 '+counts[0]+'/3 個橘圈套住深色中心，乙有 '+counts[1]+'/3。乙命中的是'+(dx?'第一個起點':'第二個起點')+'平移後的位置；不能只挑命中的一對。可換方向再預測。';});
$('restart').addEventListener('click',()=>{near.value='';invalidate();near.focus();});
})();
