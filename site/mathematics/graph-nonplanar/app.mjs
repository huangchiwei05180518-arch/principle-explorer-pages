import {cases,begin,predict,changeFace,move,back,done,trail,faceName,ledger,picture} from './model.mjs';
const $=id=>document.getElementById(id), ui=$('patrol'), links=$('visits'), stations=Array.from(links.querySelectorAll('button')), guess=$('guess'), report=$('feedback');
let s=begin(),err='';
function render(){
  const c=cases[s.which],travel=s.guess!==null,finished=travel&&done(s),seq=trail(s);
  $('shape').value=s.which;guess.value=s.guess===null?'':String(s.guess);
  $('scene').innerHTML=picture(s);
  $('road-list').textContent=c.name+'：'+c.edges.join('、')+'。'+(travel?' 圖上顯示'+faceName(s.face)+'面這一趟，雙圈是目前所在的點。':'');
  $('prediction').hidden=travel;$('pledge').hidden=!travel;$('pledge').textContent=travel?'你的外側預測：'+s.guess+' 步。現在巡查：'+faceName(s.face)+'面。':'';
  links.hidden=!!finished;
  $('walk-controls').hidden=!travel;
  stations.forEach(b=>{b.hidden=!c.edges.some(e=>e.includes(b.value));b.disabled=finished;});
  $('undo').disabled=s.pos===0;
  $('swap').hidden=!finished;
  $('other').hidden=!(finished&&s.seen.outer&&s.seen.inner);$('other').textContent=s.which==='plain'?'換加上岔路的圖':'換回三角廣場';
  $('swap').textContent=s.face==='outer'?'巡查內側面':'巡查外側面';
  const step=faceName(s.face), next=s.face==='outer'?'B':'C';
  $('task').textContent=s.pos===0?'從 A 朝 '+next+' 出發，把'+step+'面一路留在左手。先選你會走到哪個點。':finished?'已經繞完'+step+'面的一圈，回到起點 A。':'手指停在 '+seq.at(-1)+'。把'+step+'面留在左手，下一個點是哪裡？';
  $('path').textContent='已走 '+s.pos+' 步：'+Array.from(seq).join(' → ');
  const l=ledger(s);
  $('receipt').hidden=!finished;
  if(finished){
    const pick=s.guess===l.outer?'你的外側預測相符。':'你原先預測外側 '+s.guess+' 步；實際是 '+l.outer+' 步。';
    const row=f=>faceName(f)+' '+Array.from(c[f]).join(' → ')+'（'+l[f]+' 步）';
    if(s.seen.outer&&s.seen.inner)$('receipt').textContent=pick+' '+row('outer')+'，'+row('inner')+'。'+(s.which==='tail'?'CD 去一趟、回一趟，都記在外側。':'每條邊在內側與外側各記一次。')+' 兩面合計 '+l.total+' 步，等於 '+l.E+' 條邊各記兩側。';
    else $('receipt').textContent=(s.face==='outer'?pick+' ':'')+row(s.face)+'。另一本巡查簿還是空的；換面，親自走出另一邊的紀錄。';
  }else $('receipt').textContent='';
  report.textContent=err;
}
function clearTo(which=s.which){s=begin(which);err='';render();}
$('shape').onchange=()=>clearTo($('shape').value);
guess.onchange=()=>{const n=guess.value;s=begin(s.which);err='';render();guess.value=n;};
$('prediction').onsubmit=e=>{e.preventDefault();if(!guess.value){err='請先選外側面要走幾步。';render();guess.focus();return;}s=predict(s,Number(guess.value));err='預測已記下。請從 A 出發。';render();$('task').focus();};
stations.forEach(b=>b.onclick=()=>{const result=move(s,b.value);s=result.s;err=result.msg||('已走 '+s.pos+' 步，現在在 '+trail(s).at(-1)+'。'+(done(s)?'這一圈已走完，請核對下方的巡查簿。':''));render();if(done(s))$('receipt').focus();});
$('undo').onclick=()=>{s=back(s);err='已退回一步，現在在 '+trail(s).at(-1)+'。';render();};
$('swap').onclick=()=>{s=changeFace(s,s.face==='outer'?'inner':'outer');err='換巡'+faceName(s.face)+'面，從 A 重新出發。';render();$('task').focus();};
$('again').onclick=()=>{clearTo();guess.focus();};
$('other').onclick=()=>{clearTo(s.which==='plain'?'tail':'plain');$('shape').focus();};
render();$('paper-graphs').hidden=true;ui.hidden=false;
