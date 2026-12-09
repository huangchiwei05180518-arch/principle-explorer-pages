import{normalize,clauseText,cnfValue,readClause,resolve,clauseValue}from'./normal-model.mjs';import{assignments,evaluate,print}from'./depth-model.mjs';const $=s=>document.querySelector(s);
function normal(){try{const n=normalize($('#source').value),same=assignments.every(v=>evaluate(n.source,v)===cnfValue(n.clauses,v));$('#normalOutput').textContent='NNF：'+print(n.nnf)+'\nCNF 子句：\n'+(n.clauses.length?n.clauses.map((c,i)=>(i+1)+'. '+clauseText(c)).join('\n'):'∅（空子句集合，代表真）');$('#normalStatus').textContent=`共 ${n.clauses.length} 個子句。P/Q/R 的 8 種賦值逐一核對：${same?'與原式真值全部相同。':'不一致，請勿採用。'}`}catch(e){$('#normalOutput').textContent='未產生轉換結果';$('#normalStatus').textContent=e.message}}
function resolution(){try{const a=readClause($('#left').value),b=readClause($('#right').value),r=resolve(a,b,$('#pivot').value),safe=assignments.every(v=>!clauseValue(a,v)||!clauseValue(b,v)||clauseValue(r,v));$('#resolveOutput').textContent='結果：'+clauseText(r);$('#resolveStatus').textContent=`8 種賦值驗算：${safe?'沒有前提全真、結果假的情況。':'發現反模型。'}${r.some(l=>r.includes(l.startsWith('¬')?l.slice(1):'¬'+l))?'結果含互補文字，是恆真子句，不是空子句。':''}`}catch(e){$('#resolveOutput').textContent='未做歸結';$('#resolveStatus').textContent=e.message}}
$('#normalForm').onsubmit=e=>{e.preventDefault();normal()};$('#resolveForm').onsubmit=e=>{e.preventDefault();resolution()};normal();resolution();

$('#loadDistribution').addEventListener('click',()=>{$('#source').value='(P ∨ (Q ∧ R))';normal();$('#source').focus()});

$('#source').addEventListener('input',()=>{
  $('#normalOutput').textContent='';
  $('#normalStatus').textContent='公式已變更。按「轉換並逐一核對真值」查看這個公式的結果。';
});
function retireResolution(){
  $('#resolveOutput').textContent='';
  $('#resolveStatus').textContent='子句或樞紐已變更。按「做一次歸結」檢查目前的組合。';
}
for(const id of ['left','right']){
  const input=$('#'+id), insert=$('#negate-'+id);
  input.addEventListener('input',retireResolution);
  insert.hidden=false;
  insert.addEventListener('click',()=>{
    input.setRangeText('¬',input.selectionStart,input.selectionEnd,'end');
    input.focus();input.dispatchEvent(new Event('input',{bubbles:true}));
  });
}
$('#pivot').addEventListener('change',retireResolution);
