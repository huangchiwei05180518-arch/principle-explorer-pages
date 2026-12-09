import{renderTree}from'./tree-view.mjs';
import{parse,evaluate,tree,consequence,checkStep}from'./depth-model.mjs';
const $=s=>document.querySelector(s),w=x=>x?'真':'假';
function syntax(){try{const a=parse($('#formulaInput').value),v={P:$('#vp').checked,Q:$('#vq').checked,R:$('#vr').checked};renderTree($('#parseTree'),a);$('#parseTreeText').textContent=tree(a).join('\n');$('#parseResult').textContent=`解析成功；主節點為 ${a.op}。P=${w(v.P)}、Q=${w(v.Q)}、R=${w(v.R)} 時，公式為${w(evaluate(a,v))}。這是一個賦值的結果，不是恆真判定。`;}catch(e){$('#parseTree').textContent='無法建立語法樹';$('#parseTreeText').textContent='';$('#parseResult').textContent='解析未通過：'+e.message}}
function entail(){try{const raw=$('#premises').value.trim(),lines=raw?raw.split('\n').map(x=>x.trim()).filter(Boolean):[];if(lines.length>8)throw Error('前提最多 8 個。');const p=lines.map(parse),c=parse($('#conclusion').value),result=consequence(p,c);$('#models').innerHTML=result.rows.map(r=>`<tr class="${r.premises&&!r.conclusion?'no':''}"><td>${w(r.v.P)}</td><td>${w(r.v.Q)}</td><td>${w(r.v.R)}</td><td>${w(r.premises)}</td><td>${w(r.conclusion)}${r.premises&&!r.conclusion?' <strong class="countermodel-mark">反模型</strong>':''}</td></tr>`).join('');$('#entailResult').textContent=`符合全部前提的賦值有 ${result.models} 個；反模型有 ${result.counter.length} 個。${result.holds?'Γ ⊨ F 成立。':'Γ ⊨ F 不成立；標有「反模型」的列，前提全真而結論假。'}${result.models===0?'注意：前提無法同時為真，這是空真，不能視為前提合理。':''}這是語意檢查，尚未提供形式推導。`;}catch(e){$('#models').textContent='';$('#entailResult').textContent='無法檢查：'+e.message}}
$('#parseForm').onsubmit=e=>{e.preventDefault();syntax()};['#vp','#vq','#vr'].forEach(s=>$(s).onchange=syntax);$('#entailForm').onsubmit=e=>{e.preventDefault();entail()};$('#stepForm').onsubmit=e=>{e.preventDefault();$('#stepResult').textContent=checkStep($('#stepChoice').value)};syntax();entail();

$('#stepChoice').addEventListener('change',()=>{$('#stepResult').textContent='選項已變更，請重新檢查。';});

function retireSyntax(){
  $('#parseTree').replaceChildren();$('#parseTreeText').textContent='';
  $('#parseResult').textContent='公式已變更，尚未解析。按「解析並求值」查看新語法樹與真值。';
}
function retireEntailment(){
  $('#models').replaceChildren();
  $('#entailResult').textContent='前提或結論已變更。按「找模型與反模型」重新檢查這個推論。';
}
$('#formulaInput').addEventListener('input',retireSyntax);
for(const id of ['#premises','#conclusion'])$(id).addEventListener('input',retireEntailment);
