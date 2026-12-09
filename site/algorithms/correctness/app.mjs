import{parseNumbers,searchTrace,insertionTrace,comparisonCounts,coinCompare}from'./model.mjs';
const $=id=>document.getElementById(id),cell=(value,caption,seen,focus=false)=>{const d=document.createElement('div');d.className='algo-cell'+(seen?' seen':'')+(focus?' focus':'');const b=document.createElement('b');b.textContent=value;const c=document.createElement('small');c.textContent=caption;d.append(b,c);return d;};
let searchA=[],target=0,searchStates=[],si=0,sortStates=[],ti=0;
// Edited fields and applied traces represent different problems. Never leave a
// completed result or enabled step controls attached to unapplied inputs.
function pauseTrace(key){
  $(key+'Cells').replaceChildren();$(key+'Count').textContent='';
  $(key+'Status').textContent='輸入尚未套用。按「套用並重設」，或在欄位內按 Enter，再從起點觀察。';
  $(key+'Prev').disabled=true;$(key+'Next').disabled=true;$(key+'Follow').hidden=true;
}
function bindDraft(key,inputs,apply){
  for(const id of inputs){
    $(id).addEventListener('input',()=>{$(key+'Error').textContent='';pauseTrace(key)});
    $(id).addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();apply()}});
  }
}
function showSearch(){
  const s=searchStates[si],remaining=searchA.length-s.processed;
  $('searchCells').replaceChildren(...searchA.map((x,i)=>{
    const tag=i===s.found?'相等，停止':i<s.processed?'已排除':'尚未檢查';
    return cell(x,'位置 '+i+' · '+tag,i<s.processed,i===s.at);
  }));
  if(!searchA.length)$('searchCells').textContent='空陣列 []';
  const compared=s.at===null?'':`位置 ${s.at} 的 ${searchA[s.at]}${s.found===null?' ≠ ':' ＝ '}${target}。`;
  let why;
  if(s.found!==null)why=`回傳位置 ${s.found}：這是第一個相等的位置。`+(s.found?`前 ${s.found} 個都已排除。`:'')+(remaining?'後面的值不必再比。':'');
  else if(s.done)why=searchA.length?`全部 ${searchA.length} 個位置都已排除，回傳 NONE。`:'沒有任何位置可檢查，直接回傳 NONE。';
  else why=s.processed?`前 ${s.processed} 個位置都已排除，下一步比較位置 ${s.processed}。`:'還沒比較任何值。下一步從位置 0 開始。';
  $('searchStatus').textContent=compared+why+(s.done?' 搜尋演示已走完。':'');
  $('searchFollow').hidden=!s.done;
  $('searchCount').textContent=`相等比較 ${s.processed} 次；尚未檢查 ${remaining} 個位置。`;
  $('searchPrev').disabled=si===0;$('searchNext').disabled=si===searchStates.length-1;
}
function resetSearch(){try{const a=parseNumbers($('searchInput').value),raw=$('searchTarget').value;if(!/^-?\d+$/.test(raw)||+raw< -99||+raw>99)throw Error('目標請填 -99 到 99 的整數。');searchA=a;target=+raw;searchStates=searchTrace(a,target);si=0;$('searchError').textContent='';showSearch();}catch(e){pauseTrace('search');$('searchError').textContent=e.message;}}
bindDraft('search',['searchInput','searchTarget'],resetSearch);$('searchLoad').onclick=resetSearch;$('searchPrev').onclick=()=>{si--;showSearch();};$('searchNext').onclick=()=>{si++;showSearch();};document.querySelectorAll('[data-search]').forEach(b=>b.onclick=()=>{const presets={duplicate:['5, -2, 7, 7','7'],missing:['5, -2, 7, 7','8'],empty:['','7']};[$('searchInput').value,$('searchTarget').value]=presets[b.dataset.search];resetSearch();});resetSearch();
function showSort(){
  const state=sortStates[ti],done=ti===sortStates.length-1;
  $('sortCells').replaceChildren(...state.a.map((item,i)=>{
    const label=String.fromCharCode(97+item.id);
    return cell(item.value,'原標籤 '+label+(i<state.k?' · 已排序':''),i<state.k,state.key?.id===item.id);
  }));
  if(!state.a.length)$('sortCells').textContent='空陣列 [] 已排序。';
  const step=state.key
    ?`把 ${state.key.value}（原標籤${String.fromCharCode(97+state.key.id)}）從位置 ${state.from} 插到位置 ${state.to}。前 ${state.k} 個位置現在有序，且元素沒有遺失或新增。`
    :`起點：前 ${state.k} 個元素已排序。`;
  $('sortStatus').textContent=step+(done?' 排序演示已走完。':' 按「下一輪插入」觀察接下來的排序。');
  $('sortCount').textContent=`鍵值比較累計 ${state.comparisons} 次；向右搬移累計 ${state.shifts} 次。`;
  $('sortPrev').disabled=ti===0;
  $('sortNext').disabled=done;
  $('sortFollow').hidden=!done;
}
function resetSort(){try{sortStates=insertionTrace(parseNumbers($('sortInput').value));ti=0;$('sortError').textContent='';showSort();}catch(e){pauseTrace('sort');$('sortError').textContent=e.message;}}
bindDraft('sort',['sortInput'],resetSort);$('sortLoad').onclick=resetSort;$('sortPrev').onclick=()=>{ti--;showSort();};$('sortNext').onclick=()=>{ti++;showSort();};document.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{$('sortInput').value={sorted:'1, 2, 3, 4, 5',reverse:'5, 4, 3, 2, 1',duplicate:'3, 1, 3, 2'}[b.dataset.sort];resetSort();});resetSort();
function growth(){const n=+$('size').value;$('sizeValue').textContent=n;const {best,worst}=comparisonCounts(n);$('growthRows').innerHTML=`<div class="growth-row"><span>已排序 ${best}</span><div class="growth-bar" style="width:${100*best/worst}%"></div></div><div class="growth-row"><span>反序 ${worst}</span><div class="growth-bar" style="width:100%;background:#be7541"></div></div>`;$('growthBody').innerHTML=[n,2*n,4*n].map(k=>{const c=comparisonCounts(k);return`<tr><th scope="row">${k}</th><td>${c.best}</td><td>${c.worst}</td></tr>`;}).join('');$('growthText').textContent=`n＝${n}：已排序比較 ${best} 次，嚴格反序比較 ${worst} 次。長條以本次反序值作100%；表格才可跨不同n比較。這是理論鍵值比較數，不是執行秒數。`;}$('size').oninput=growth;growth();
function coins(){const amount=+$('amount').value,{greedy,best}=coinCompare(amount);$('amountValue').textContent=amount;for(const[id,xs]of[['greedyCoins',greedy],['bestCoins',best]]){const box=$(id);box.replaceChildren();if(!xs.length)box.textContent='0 枚（總額 0）';for(const x of xs){const s=document.createElement('span');s.className='coin';s.textContent=x;box.append(s);}const p=document.createElement('p');p.textContent=`共 ${xs.length} 枚，總額 ${amount}`;box.append(p);}$('coinResult').textContent=greedy.length===best.length?'這個金額上兩者同樣少，但單一成功例不能證明所有金額都最優。':`反例成立：貪婪用 ${greedy.length} 枚，完整列舉找到 ${best.length} 枚。合法找零不等於枚數最少。`;}$('amount').oninput=coins;coins();
