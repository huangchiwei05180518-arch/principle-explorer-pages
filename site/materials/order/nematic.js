/* Both checks read the same drawn rods. The transparent tracing copies A's actual center
   coordinates for both cards; B is never used as a template for its own "match". */
(()=>{'use strict';
const $=id=>document.getElementById(id),answer=$('decision'),form=$('pred-form'),cards=$('sample-cards'),tools=$('bench-tools');
const svgNS='http://www.w3.org/2000/svg',wrap=angle=>((angle%180)+180)%180;
const gap=(a,b)=>Math.min(wrap(a-b),180-wrap(a-b));
const fields=['a','b'].map(letter=>{const svg=$('plate-'+letter);svg.dataset.card=letter;
 return {svg,letter,sites:Array.from(svg.querySelectorAll('.site'),el=>({el,x:Number(el.dataset.x),y:Number(el.dataset.y),a:Number(el.dataset.angle),bearing:el.querySelector('.bearing')}))};});
const tracing=fields[0].sites.map(({x,y})=>({x,y}));
for(const f of fields){const layer=f.svg.querySelector('.tracing');layer.replaceChildren(...tracing.map(({x,y})=>{const c=document.createElementNS(svgNS,'circle');c.setAttribute('class','register');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',6);return c;}));}
let tool='raw',ruler=0;
const pressed=(btn,v)=>$(btn).setAttribute('aria-pressed',String(v));
function draw(){
 const turned=$('turn-b').checked,counts=[];const tags={raw:['觀察卡','觀察卡'],centers:['描下甲的空圈','把甲的空圈蓋上乙的實點'],angles:['量角尺上的甲',turned?'原地轉過 90° 的乙':'量角尺上的乙']};
 for(const [i,f] of fields.entries()){let hits=0;f.svg.dataset.tool=tool;
  for(const r of f.sites){const a=wrap(r.a+(i&&turned?90:0));r.bearing.setAttribute('transform','rotate('+a+')');const hit=tool==='angles'&&gap(a,ruler)<=15;if(hit)hits++;r.el.setAttribute('class',hit?'site hit':'site');}
  counts.push(hits);$('tag-'+f.letter).textContent=tags[tool][i];const name=i?'乙':'甲';
  $('desc-'+f.letter).textContent=tool==='raw'?'長線代表長軸，中點代表中心。可展開文字觀察資料，逐根比較位置和朝向。':tool==='centers'?(i?'乙的實點上疊著從甲描來的十二個橘色空圈。':'甲的十二個中心改描成橘色空圈，不畫棒軸。'):name+'圖共有十二根棒，'+hits+' 根的長軸和'+(ruler?'垂直':'水平')+'尺夾角不超過 15°，棒旁加兩道線。';
 }
 $('gauge-axis').setAttribute('transform','rotate('+ruler+' 54 54)');$('gauge-desc').textContent=(ruler?'垂直線上下':'水平線左右')+'各放一個半角 15° 的扇區。';
 pressed('centers',tool==='centers');pressed('axes',tool==='angles');pressed('h-ruler',ruler===0);pressed('v-ruler',ruler===90);$('gauge').hidden=tool!=='angles';
 const matches=tracing.filter(p=>fields[1].sites.some(q=>q.x===p.x&&q.y===p.y)).length;
 $('result').textContent=tool==='raw'?'':tool==='centers'?'原位疊圖：甲的 '+matches+'/'+tracing.length+' 個空圈套住乙的中心。這是「兩張卡的中心相同」，並沒有做週期平移。':(ruler?'垂直尺':'水平尺')+'，含 15° 邊界：甲 '+counts[0]+'/12，乙 '+counts[1]+'/12。'+(turned?'乙的各棒都轉了 90°，彼此的夾角不變。':'棒旁兩道線標出通過的棒；沒有被標出不表示那裡沒有棒。');
}
function reset(){tool='raw';ruler=0;$('turn-b').checked=false;$('observation-slot').append(cards);tools.hidden=true;$('answer-note').textContent='';draw();}
form.hidden=false;reset();answer.addEventListener('change',reset);
const practice=$('nematic-practice');
practice?.addEventListener('toggle',()=>{
 if(!practice.open&&!tools.hidden){answer.value='';reset();}
});
form.addEventListener('submit',e=>{e.preventDefault();if(!answer.value){reset();answer.focus();return;}
 $('answer-note').textContent=answer.value==='axis'?'判斷吻合。先核對中心，再換量角尺看棒軸。':'把兩個判斷分開查：先疊中心，再量長軸，看看原先哪部分要改。';
 tool='centers';ruler=0;$('turn-b').checked=false;tools.hidden=false;$('evidence-window').append(cards);draw();$('tool-title').focus();});
for(const [id,mode] of [['centers','centers'],['axes','angles']])$(id).addEventListener('click',()=>{tool=mode;draw();});
for(const [id,a] of [['h-ruler',0],['v-ruler',90]])$(id).addEventListener('click',()=>{ruler=a;draw();});
$('turn-b').addEventListener('change',draw);
$('again').addEventListener('click',()=>{answer.value='';reset();answer.focus();});
})();
