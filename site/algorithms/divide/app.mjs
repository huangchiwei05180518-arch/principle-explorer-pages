import{lowerBoundTrace,mergeTrace,mergeSortTrace,costLevels}from'./model.mjs';
const $=id=>document.getElementById(id);const parse=s=>{if(!s.trim())return[];const a=s.split(',').map(x=>x.trim());if(a.some(x=>x===''||!Number.isFinite(Number(x))))throw Error('請使用逗號分隔有限數字');return a.map(Number)};
function steps(prefix,build,render){let states=[],pos=0;const paint=()=>{if(!states.length)return;$(prefix+'-view').replaceChildren();render(states[pos],$(prefix+'-view'));$(prefix+'-count').textContent=`步驟 ${pos+1} / ${states.length}`;$(prefix+'-prev').disabled=pos===0;$(prefix+'-next').disabled=pos===states.length-1;};const reset=()=>{try{states=build();pos=0;paint();$(prefix+'-error').textContent='';}catch(e){states=[];pos=0;$(prefix+'-view').replaceChildren();$(prefix+'-count').textContent='尚無可用步驟，請修正輸入後重新開始。';$(prefix+'-prev').disabled=true;$(prefix+'-next').disabled=true;$(prefix+'-error').textContent=e.message;}};$(prefix+'-run').onclick=reset;$(prefix+'-prev').onclick=()=>{if(pos)pos--;paint()};$(prefix+'-next').onclick=()=>{if(pos<states.length-1)pos++;paint()};reset()}
function p(el,s){const x=document.createElement('p');x.textContent=s;el.append(x)}function row(el,items){const ul=document.createElement('div');ul.className='tiles';for(const item of items){const span=document.createElement('span');span.textContent=item.text;span.className=item.className||'';ul.append(span)}el.append(ul)}
let input=[];
steps('binary',()=>{const candidate=parse($('binary-input').value);const x=Number($('binary-target').value);if($('binary-target').value.trim()==='')throw Error('請填寫門檻');for(let i=1;i<candidate.length;i++)if(candidate[i]<candidate[i-1])throw Error(`陣列必須由小到大（可相等）：A[${i-1}] = ${candidate[i-1]} > A[${i}] = ${candidate[i]}。請修正這兩個位置後重新開始。`);const result=lowerBoundTrace(candidate,x);input=candidate;return result.states},(s,el)=>{p(el,`未知區間 [${s.lo}, ${s.hi})；剛比較位置 ${s.mid??'尚無'}。`);row(el,input.map((v,i)=>({text:`${i}: ${v} · ${i<s.lo?'小於門檻':i>=s.hi?'不小於門檻':'待判定'}`,className:i<s.lo?'left':i>=s.hi?'right':'unknown'})));if(s.lo===s.hi)p(el,`答案位置 ${s.lo}${s.lo===input.length?'（找不到符合元素，不讀取此位置）':''}`)});
let mergeLeft=[],mergeRight=[];
steps('merge',()=>{const left=parse($('merge-left').value),right=parse($('merge-right').value),trace=mergeTrace(left,right);mergeLeft=left;mergeRight=right;return trace.states.map((state,index)=>({...state,previous:index?trace.states[index-1]:null}));},(s,el)=>{
 const previous=s.previous,ci=previous?previous.i:s.i,cj=previous?previous.j:s.j,last=s.out.at(-1),done=s.i===mergeLeft.length&&s.j===mergeRight.length;
 p(el,previous?'本步標示：框線是選取前的候選，✓ 是本步加入輸出的元素。':'起始狀態：框線是接下來要比較的兩個候選。');
 function sourceRow(title,values,prefix,taken,candidate){const block=document.createElement('div');block.className='merge-source';const heading=document.createElement('h4');heading.textContent=title;block.append(heading);if(!values.length)p(block,'空列：沒有候選元素。');else row(block,values.map((v,k)=>{const selected=!!previous&&last?.id===prefix+k,head=k===candidate;return{text:`${v} [${prefix+k}]${selected?' ✓ 本步選取':head?' · 本步候選':k<taken?' · 已輸出':''}`,className:[k<taken?'merge-consumed':'',head?'merge-candidate':'',selected?'merge-picked':''].filter(Boolean).join(' ')}}));el.append(block)}
 sourceRow('左原列',mergeLeft,'L',s.i,ci);sourceRow('右原列',mergeRight,'R',s.j,cj);
 const reason=document.createElement('p');reason.className='merge-reason';
 if(!previous){reason.textContent=done?'兩列都是空列，合併已完成，沒有鍵比較。':ci===mergeLeft.length?'左列為空。下一步直接取右列首個元素，不需要鍵比較。':cj===mergeRight.length?'右列為空。下一步直接取左列首個元素，不需要鍵比較。':`下一步比較左 ${mergeLeft[ci]} [L${ci}] 與右 ${mergeRight[cj]} [R${cj}]。相等時先取左列。`;}
 else if(ci===mergeLeft.length){reason.textContent=`左列已耗盡，直接取右 ${last.v} [${last.id}]；本步不增加鍵比較。`;}
 else if(cj===mergeRight.length){reason.textContent=`右列已耗盡，直接取左 ${last.v} [${last.id}]；本步不增加鍵比較。`;}
 else{const a=mergeLeft[ci],b=mergeRight[cj];reason.textContent=a===b?`左 ${a} [L${ci}] = 右 ${b} [R${cj}]：先取左 [${last.id}]，保留相等元素原有的左右先後順序，維持穩定性。`:`左 ${a} [L${ci}] ${a<b?'<':'>'} 右 ${b} [R${cj}]：取較小的${a<b?'左':'右'}元素 ${last.v} [${last.id}]。`;}
 el.append(reason);p(el,`左列已取 ${s.i} / ${mergeLeft.length} 個，右列已取 ${s.j} / ${mergeRight.length} 個；鍵比較 ${s.comparisons} 次。`);
 const outputHeading=document.createElement('h4');outputHeading.textContent='目前輸出（由左到右）';el.append(outputHeading);row(el,s.out.map((x,k)=>({text:`${x.v} [${x.id}]${previous&&k===s.out.length-1?' ✓ 新增':''}`,className:previous&&k===s.out.length-1?'merge-picked':''})));if(!s.out.length)p(el,'尚未輸出。');if(done)p(el,'合併完成。每個元素都已輸出，兩個原列內的相對順序保持不變。');
});
steps('sort',()=>mergeSortTrace(parse($('sort-input').value)).events,(s,el)=>{p(el,`${{visit:'進入子問題',base:'到達基底',merge:'完成合併'}[s.kind]}：區間 [${s.lo}, ${s.hi})，深度 ${s.depth}，累積鍵比較 ${s.comparisons} 次。`);row(el,s.array.map((x,i)=>({text:`${x.v} [原位置${x.id}]`,className:i>=s.lo&&i<s.hi?'unknown':''})));});
function tree(){const el=$('tree-view');try{const n=Number($('tree-n').value),mode=$('tree-mode').value,levels=costLevels(n,mode);el.replaceChildren();for(const l of levels){p(el,`深度 ${l.depth}：${l.sizes.join(' + ')}；本層模型工作量 ${l.work}，基底 ${l.bases} 個。`)}p(el,'這張樹在長度≤1時停止，只比較工作量成長：非基底問題按區間長度計，單路徑二分每層算1。它不是上方 lower bound 的逐步比較計數；基底成本另列。');$('tree-error').textContent='';}catch(e){$('tree-error').textContent=e.message}}$('tree-run').onclick=tree;tree();

// Transfer question: keep the worked example separate and invalidate feedback on either edit.
const rangeChoice=$('bound-range'), witness=$('bound-witness'), boundFeedback=$('bound-feedback');
function clearBound(){boundFeedback.textContent='';}
rangeChoice.addEventListener('change',clearBound);
witness.addEventListener('input',clearBound);
$('bound-check').addEventListener('click',()=>{
  const raw=witness.value.trim();
  if(!rangeChoice.value||raw===''){boundFeedback.textContent='先選未知區間，再填左側符合門檻的位置。';return;}
  if(rangeChoice.value!=='left'){boundFeedback.textContent='中點夠大只證明位置 4 與其右側的值都夠大，並沒有排除左邊。試著調整未知區間。';return;}
  if(raw!=='3'){boundFeedback.textContent='未知區間正確。再從索引 0、1、2、3 中找值不小於 6 的位置，不要把元素的值當成索引。';return;}
  boundFeedback.textContent='判斷正確：設 hi = 4，尚未判定的元素在 [0, 4)。位置 3 的值也是 6，位置 2 的值只有 4；排序保證更早的值也不夠大，所以第一個符合的位置是 3。';
});
