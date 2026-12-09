/* One slice, two committed hops. One fixed plane, two choices of normal. */
(()=>{'use strict';
const logs={a:[1,-1,1,1,1,-1,1,1],b:[1,-1,1,-1,1,-1,1,-1]};
function tally(events,normal){const r=events.filter(x=>x===1).length,l=events.length-r,n=(r-l)*normal;return {r,l,n,j:n===0?0:n/8};}
const states={
 v:[{tag:119,follow:45,small:82,empty:'C'},{tag:193,follow:45,small:82,empty:'B'},{tag:193,follow:119,small:82,empty:'A'}],
 i:[{tag:119,follow:45,small:82,empty:null},{tag:119,follow:45,small:156,empty:null},{tag:119,follow:45,small:230,empty:null}]};
if(typeof module!=='undefined'&&module.exports){module.exports={logs,tally,states};return;}
const $=id=>document.getElementById(id),jp=$('jump-guess'),fg=$('flux-guess');let step=0,correct=null,run=0,queued=false,firstLanded=Promise.resolve();
const stamp=[['甲，第 0 步。上排 C 是空的；雙圈原子在 B。','甲，第 1 步。雙圈原子在 C，空位在 B。','甲，第 2 步。原在 A 的另一顆原子填 B；雙圈原子仍在 C，空位在 A。'],['乙，第 0 步。兩排大原子都在正常位點；小原子在左邊第一個虛線菱形。','乙，第 1 步。小原子在中間的菱形，上、下兩排不變。','乙，第 2 步。小原子到了右邊的菱形，八個主體原子都還在原位。']];
function draw(animate=false){
 const k=$('kind').value,i=k==='i',s=states[k][step],svg=$('map'); svg.classList.toggle('hop-motion',animate);
 for(const [id,val] of [['holes',i],['extra-host',i],['small',i],['ring',!i]])$(id).setAttribute('visibility',val?'visible':'hidden');
 for(const [id,x,y] of [['tagged',s.tag,61],['follower',s.follow,61],['small',s.small,106]])$(id).style.transform='translate('+x+'px, '+y+'px)';
 const cap=stamp[i?1:0][step];$('map-caption').textContent=cap+(i?' 菱形表示可停留的間隙；小圓中的白點是追蹤標記。':' 雙圈只為認出同一顆原子。');$('map-d').textContent=cap+' 下排四個正常位點始終都有主體原子。';
 $('jump-question').textContent=i?'若小原子從左邊的菱形跳到中間，哪個正常位點會變空？':'若雙圈原子從 B 跳進右邊相鄰的空處，跳完哪個正常位點是空的？';
 $('next-jump').disabled=step!==1;$('jump-form').querySelector('button').disabled=step!==0;
 const feedback=$('jump-feedback');
 if(!step){feedback.textContent='';return;}
 const f=step===1?(correct?'符合圖中的變化。':'對照起點再看：'):'接著換位。';feedback.textContent=f+' '+cap;
}
function restart(clear=true){run++;queued=false;step=0;correct=null;if(clear)jp.value='';draw();}
$('kind').addEventListener('change',()=>restart());jp.addEventListener('change',()=>restart(false));
$('jump-form').addEventListener('submit',e=>{e.preventDefault();if(!jp.value||step!==0)return;correct=jp.value===($('kind').value==='v'?'B':'none');step=1;draw(true);const moving=$($('kind').value==='v'?'tagged':'small');firstLanded=Promise.allSettled(moving.getAnimations().map(a=>a.finished));$('next-jump').focus({preventScroll:true});});
$('next-jump').addEventListener('click',async()=>{if(step!==1||queued)return;const token=run;queued=true;await firstLanded;if(token!==run||step!==1)return;queued=false;step=2;draw(true);if(document.activeElement===$('next-jump')||document.activeElement===document.body)$('reset-jump').focus({preventScroll:true});});
$('reset-jump').addEventListener('click',()=>{restart();jp.focus({preventScroll:true});});
function clearFlux(clearChoice=true){$('flux-feedback').textContent='';if(clearChoice)fg.value='';}
function loadLog(){const k=$('record').value;$('log-window').textContent=k==='a'?'時窗甲':'時窗乙';const list=$('events');list.replaceChildren(...logs[k].map(v=>{const li=document.createElement('li');li.textContent=v===1?'左→右':'右→左';return li;}));clearFlux();}
$('record').addEventListener('change',loadLog);$('normal').addEventListener('change',()=>clearFlux());fg.addEventListener('change',()=>clearFlux(false));
$('flux-form').addEventListener('submit',e=>{e.preventDefault();if(!fg.value)return;const norm=Number($('normal').value),{r,l,j}=tally(logs[$('record').value],norm),n=r-l;
 const sum=norm===1?r+' − '+l:l+' − '+r,sign=x=>x>0?'+'+x:String(x);
 $('flux-feedback').textContent=(Math.sign(j)===Number(fg.value)?'判斷正確。':'再對照你選的正方向。')+' 向右 '+r+' 次、向左 '+l+' 次。'+(n===0?'左右兩側經 P 都沒有淨得失，但有八次穿越。':'左區經 P 淨流出 '+n+' 個，右區經 P 淨流入 '+n+' 個，是同一筆。')+' 取向'+(norm===1?'右':'左')+'為正：('+sum+') / (2 × 4) = '+sign(j)+' 個原子/(nm²·s)。';
});
document.querySelectorAll('.live-controls').forEach(e=>{e.hidden=false;});draw();loadLog();
})();
