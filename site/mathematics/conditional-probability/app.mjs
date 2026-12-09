const labels=['甲1','乙1','乙2','乙3'],stars=[true,true,false,false],mass={box:[6,2,2,2],pool:[3,3,3,3]};
const ruleNotes={box:'先公平選盒：每盒各拿一半機會，再由盒內的卡平分。★ 是星星，☾ 是月亮。',pool:'四張合抽：把卡混在一起，每張都有同樣機會。★ 是星星，☾ 是月亮。'};
export function result(mode){
 if(!Object.hasOwn(mass,mode))throw new RangeError('unknown sampling rule');
 const cards=mass[mode].map((w,i)=>({label:labels[i],star:stars[i],w})),den=cards.filter(c=>c.star).reduce((t,c)=>t+c.w,0);
 function reduced(n,d){let a=n,b=d;while(b)[a,b]=[b,a%b];return n/a+'/'+d/a;}
 return {cards,den,a:reduced(cards[0].w,den),b:reduced(cards[1].w,den),correct:cards[0].w===cards[1].w?'tie':'A'};
}
export function mount(d){
 const elem=id=>d.getElementById(id),[lab,mode,caption,raw,form,next,reset,note,newBoard]=['lab','rule-choice','rule-note','raw-board','guess-form','next','restart-trial','lab-note','new-board'].map(elem);
 if(!lab||!mode||!caption||!raw||!form||!next||!reset||!note||!newBoard)return;
 let step=0;
 const make=(tag,txt,cls)=>{const el=d.createElement(tag);if(txt)el.textContent=txt;if(cls)el.className=cls;return el;};
 function board(host,items,total,masked,heading){
  const bar=make('div',null,'scale');bar.style.setProperty('--total',total);bar.setAttribute('role','img');bar.setAttribute('aria-label',heading+'。'+items.map(x=>x.label+'（'+(x.star?'星星':'月亮')+'）'+x.w+' 格'+(masked?(x.star?'，保留':'，排除'):'')).join('；'));
  for(const x of items){const el=make('span',null,'part'+(masked?(x.star?' kept':' removed'):''));el.style.setProperty('--n',x.w);
   const name=make('b',x.label),sign=make('span',x.star?'★':'☾','sigil'),amount=make('small',x.w+'格');sign.setAttribute('aria-hidden','true');el.append(name,sign,amount);bar.append(el);}
  host.replaceChildren(make('h3',heading),bar);
 }
 function initialize(msg){
  step=0;form.reset();newBoard.hidden=true;newBoard.replaceChildren();caption.textContent=ruleNotes[mode.value];
  board(raw,result(mode.value).cards,12,false,'原來的全部機會：12 格');next.textContent='第 1 步：只留星星';next.setAttribute('aria-disabled','false');note.textContent=msg;
 }
 mode.addEventListener('change',()=>initialize('已換抽法，請用現在的格數重新預測。'));
 form.addEventListener('change',()=>{const cur=form.querySelector('input:checked');initialize('已選擇預測，請先留下星星。');if(cur)cur.checked=true;});
 form.addEventListener('submit',ev=>{ev.preventDefault();if(step===2)return;const chosen=form.querySelector('input:checked');
  if(!chosen){note.textContent='請先選一個預測，再進行第 1 步。';form.querySelector('input').focus();return;}
  const r=result(mode.value);
  if(step===0){step=1;board(raw,r.cards,12,true,'保留星星，劃去月亮');next.textContent='第 2 步：換成新分母';
   note.textContent='劃去乙2、乙3；原來 12 格裡，星星留下 '+r.den+' 格。先想：甲1 應該除以 12，還是除以 '+r.den+'？';}
  else{step=2;newBoard.hidden=false;board(newBoard,r.cards.filter(x=>x.star),r.den,true,'以星星的 '+r.den+' 格當作全部');
   newBoard.append(make('p','甲盒：'+r.cards[0].w+'/'+r.den+' = '+r.a+'；乙盒：'+r.cards[1].w+'/'+r.den+' = '+r.b+'。'));
   next.textContent='已換成新分母';next.setAttribute('aria-disabled','true');const verdict=r.correct==='tie'?'兩盒一樣可能':'甲盒較可能';
   note.textContent=(chosen.value===r.correct?'符合你的預測。':'重新比較：')+verdict+'。現在只和留下的星星相比，甲盒佔 '+r.a+'，乙盒佔 '+r.b+'。';}
 });
 reset.addEventListener('click',()=>{initialize('已清除預測，抽法未變。');form.querySelector('input').focus();});
 initialize('先預測來源，再逐步核對。');lab.hidden=false;
}
if(typeof document!=='undefined')mount(document);
