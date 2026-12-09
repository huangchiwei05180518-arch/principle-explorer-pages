import {groups,guessValue} from './model.mjs';
const by=id=>document.getElementById(id),ui=by('ogf-ui'),form=by('ogf-form'),length=by('ogf-n'),guess=by('ogf-guess'),msg=by('ogf-msg'),out=by('ogf-out'),count=by('ogf-total'),list=by('ogf-groups'),more=by('ogf-more'),state=by('ogf-state');
const mode=()=>form.querySelector('input[name="ogf-mode"]:checked').value;
const make=(tag,s,cl)=>{const el=document.createElement(tag);if(s!==undefined)el.textContent=s;if(cl)el.className=cl;return el;};
let rows=[],shown=0;
function clear(){out.hidden=true;list.replaceChildren();rows=[];shown=0;msg.textContent='';state.textContent='';count.textContent='';}
function appendGroup(){
  if(shown>=rows.length)return;
  const {l,s,words}=rows[shown++],ordered=mode()==='strip',li=make('li'),k=ordered?words.length:1;
  li.append(make('strong',`長片 ${l} 塊、短片 ${s} 塊：${k} 種`));
  if(ordered){let examples=make('div',undefined,'strips');for(const w of words){let word=make('span',undefined,'word');word.setAttribute('role','img');word.setAttribute('aria-label',w?w.split('').map(x=>x==='S'?'短':'長').join('、'):'空排列');if(w){for(const char of w){const p=make('span',char==='S'?'短':'長',char==='S'?'short':'long');p.setAttribute('aria-hidden','true');word.append(p);}}else word.append(make('span','空排列'));examples.append(word);}li.append(examples);}else{li.append(make('p',`總長 ${s} × 1 ＋ ${l} × 2 ＝ ${s+2*l}。只記短、長片數，不另排順序。`));}
  list.append(li);more.setAttribute('aria-disabled',String(shown>=rows.length));let progress=`已展開 ${shown}／${rows.length} 組。`;
  if(shown>=rows.length)progress+=`各組${ordered?'排法':'選法'}相加是 ${rows.reduce((v,r)=>v+(ordered?r.words.length:1),0)} 種。`;
  state.textContent=progress;
}
function changed(){clear();guess.value='';}
length.addEventListener('change',changed);form.querySelectorAll('input[name="ogf-mode"]').forEach(r=>r.addEventListener('change',changed));guess.addEventListener('input',clear);
form.addEventListener('submit',e=>{e.preventDefault();clear();const pred=guessValue(guess.value);if(pred===null){msg.textContent='先輸入你預測的種數（0 到 99999 的整數），再核對。';guess.focus();return;}
  const n=Number(length.value);rows=groups(n);const ordered=mode()==='strip',answer=rows.reduce((a,r)=>a+(ordered?r.words.length:1),0);msg.textContent=pred===answer?`預測正確：${answer} 種。`:`你預測 ${pred} 種；實際是 ${answer} 種。${ordered?'換順序可能得到新鋪法。':'內容相同的袋子只算一次。'}`;
  count.textContent=`長 ${n} 格 · ${ordered?'從左到右鋪排':'只記袋中片數'}。以下依長片數分組，從 0 塊開始。`;out.hidden=false;appendGroup();});
more.addEventListener('click',appendGroup);by('ogf-reset').addEventListener('click',()=>{form.reset();clear();length.focus();});ui.hidden=false;
