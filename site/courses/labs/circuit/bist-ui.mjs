import {workbenchBist} from './bist-project.mjs?v=1';
import {escape as esc} from '../../../vlsi-test/circuit-editor/schematic.mjs';
const opt=(v,label)=>'<option value="'+esc(v)+'">'+esc(label)+'</option>';
export function bistUI({getProject,download}){
 let result=null,err='',seed='1000',tap=3,cycles=6,fault='',inputs=[],outputs=[];
 function available(){const p=getProject();return {ins:p.nodes.filter(n=>n.type==='INPUT'),nets:p.nodes,outs:p.nodes.filter(n=>n.type==='OUTPUT')};}
 function render(){
  const {ins,nets,outs}=available();
  if(!inputs.length)inputs=Array.from({length:4},(_,i)=>ins[i]?.id??null);
  if(!outputs.length)outputs=Array.from({length:4},(_,i)=>outs[i]?.id??null);
  inputs=inputs.map(id=>ins.some(n=>n.id===id)?id:null);outputs=outputs.map(id=>nets.some(n=>n.id===id)?id:null);
  if(fault&&!nets.some(n=>n.id===fault.split(':')[0]))fault='';
  const mapping=(type,nodes)=>Array.from({length:4},(_,i)=>'<label>'+ (type==='input'?'Q'+(3-i)+' →':'I'+i+' ←')+
   ' <select data-bist="'+type+i+'">'+opt('',type==='input'?'不接':'補 0')+nodes.map(n=>opt(n.id,n.name)).join('')+'</select></label>').join('');
  const rows=result?'<div data-bist-result><p role="status">正常簽章 '+result.signatureGood+(fault?'／故障簽章 '+result.signatureFaulty:'')+
   (fault?(result.alias?'。逐拍不同但簽章相同：發生混疊。':result.anyDifference?'。簽章能區分本次故障。':'。這批樣式未在觀測點顯示差異。'):'。')+'</p>'+
   '<div class="scroll"><table><caption>依 Q3→Q0 產生樣式，依 I0→I3 輸入 MISR</caption><thead><tr><th>拍</th><th>LFSR</th><th>正常觀測</th><th>正常簽章</th>'+(fault?'<th>故障觀測</th><th>故障簽章</th>':'')+'</tr></thead><tbody>'+
   result.trace.map(t=>'<tr><th>'+t.cycle+'</th><td>'+t.pattern+'</td><td>'+t.good.join('')+'</td><td>'+t.signatureGood.join('')+'</td>'+
    (fault?'<td>'+t.faulty.join('')+'</td><td>'+t.signatureFaulty.join('')+'</td>':'')+'</tr>').join('')+
   '</tbody></table></div><button type="button" data-cmd="bist-export">匯出樣式與簽章 JSON</button></div>':'';
  return '<p>LFSR 將二進位樣式送入目前電路，四路 MISR 壓縮指定觀測值。未分配的電路輸入沿用目前值。這是理想組合測試，不是掃描 BIST 或 ATPG。</p>'+
   '<details'+(result?'':' open')+'><summary>樣式接線與觀測順序</summary><div class="bar">'+mapping('input',ins)+'</div><div class="bar">'+mapping('output',nets)+'</div></details>'+
   '<div class="bar"><label>種子 <input data-bist="seed" maxlength="4" value="'+esc(seed)+'"></label><label>回授 <select data-bist="tap">'+opt('3','Q3 XOR Q0')+opt('2','Q2 XOR Q0')+'</select></label>'+
   '<label>拍數 <input type="number" min="1" max="15" data-bist="cycles" value="'+esc(String(cycles))+'"></label>'+
   '<label>固定故障 <select data-bist="fault">'+opt('','無')+nets.filter(n=>n.type!=='OUTPUT').flatMap(n=>[0,1].map(v=>opt(n.id+':'+v,n.name+' = '+v))).join('')+'</select></label>'+
   '<button type="button" data-cmd="bist-run">產生樣式並壓縮</button></div>'+(err?'<p data-bist-alert role="alert">'+esc(err)+'</p>':'')+rows;
 }
 function sync(root){root.querySelectorAll('select[data-bist]').forEach(n=>{
  const k=n.dataset.bist;n.value=k==='tap'?String(tap):k==='fault'?fault:(k.startsWith('input')?inputs:outputs)[Number(k.at(-1))]??'';
 });}
 return {render,sync,invalidate(){result=null;err='';},
  set(k,v){if(k==='seed')seed=v;else if(k==='tap')tap=Number(v);else if(k==='cycles')cycles=Number(v);else if(k==='fault')fault=v;
   else if(/^(input|output)[0-3]$/.test(k))(k.startsWith('input')?inputs:outputs)[Number(k.at(-1))]=v||null;
   result=null;err='';
  },
  run(){result=null;err='';try{const [site,b]=fault.split(':');result=workbenchBist(getProject(),{seed,tap,cycles,inputs,outputs,fault:site?{site,bit:Number(b)}:null});}catch(e){err=e.message;}},
  save(){if(result)download('circuit-lfsr-misr.json',JSON.stringify({seed,tap,cycles,inputs,outputs,fault,result},null,2),'application/json');}
 };
}
