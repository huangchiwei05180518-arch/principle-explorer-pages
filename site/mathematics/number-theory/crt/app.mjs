import {presets,solve,judge,timeline,nat,mod} from './model.mjs';
const $=s=>document.getElementById(s),root=$('bench');
if(root){
 const mode=()=>root.querySelector('input[name="verdict"]:checked')?.value||'',c=()=>presets[+$('preset').value];
 let next=false,success=false;
 const clear=()=>{success=next=false;$('feedback').textContent='';$('result').hidden=true;$('plot').replaceChildren();$('window-note').textContent='';$('explanation').textContent='';};
 const switchMode=()=>{clear();$('yes-fields').hidden=mode()!=='yes';$('no-fields').hidden=mode()!=='no';};
 const reset=()=>{root.querySelectorAll('input').forEach(el=>el.type==='radio'?el.checked=false:el.value='');switchMode();const p=c();$('case-rule').textContent='甲每 '+p.m+' 秒閃一次，首閃在第 '+p.a+' 秒；乙每 '+p.n+' 秒閃一次，首閃在第 '+p.b+' 秒。';};
 const draw=()=>{if(!success)return;const p=c(),{period:L,r}=solve(p),target=r===null?null:r+(next?L:0),start=r===null?(next?Math.min(8,Math.max(0,L-8)):0):Math.max(0,target-2),v=timeline(p,start);$('plot').innerHTML=v.svg;$('window-note').textContent=v.caption+(r===null?' 此圖只展示一段；無解的理由是共同因數下的餘數衝突。':' 同一欄雙記號是同拍，第 '+target+' 秒是這次核對的位置。');$('view').textContent=r===null?(next?'回到第一段':'看另一段時間'):(next?'看首次同拍':'看下一次同拍');};
 const msgs={mode:'請先判斷兩盞燈會不會同拍。',badtime:'請填一個從第 0 秒起的整秒時刻（最多 30 位數）。','only-a':'這一秒只有甲閃。保留甲的規則，換一個也符合乙的時刻。','only-b':'這一秒只有乙閃。請用同一個時刻再查甲。',neither:'這一秒兩盞都不閃；檢查你填的是時刻，不是每隔幾秒。',badperiod:'同拍時刻對了。相鄰兩次的間距要填正整數（最多 30 位數）。',notperiod:'時刻對了，但加上這個間距後，至少一盞燈不在原來的循環位置。',notleast:'這會帶回同拍，卻跳過了中間的一次；請找最小正共同間距。',badfactor:'請填大於 1 的整數作為衝突證據（最多 30 位數）。',notcommon:'這個數沒有同時整除甲、乙的週期，不能作共同限制。',noclash:'它雖是兩個週期的共同因數，兩個首閃時刻除以它的餘數卻相同；尚未證明衝突。'};
 const remainder=(value,period)=>((value%period)+period)%period;
 function feedback(code,caseData,solution){
  const {m,n,a,b}=caseData;
  const message=msgs[code];
  if(['only-a','only-b','neither'].includes(code)){
   const x=nat($('witness').value);
   if(solution.r===null){
    const observation=code==='only-a'?'這一秒只有甲閃。':code==='only-b'?'這一秒只有乙閃。':'這一秒兩盞都不閃。';
    if(m%2===0&&n%2===0&&mod(a-b,2)===1){
     return observation+' 這組條件沒有同拍時刻。兩個週期皆為偶數，甲只在'+(a%2?'奇':'偶')+'數秒閃，乙只在'+(b%2?'奇':'偶')+'數秒閃。改用共同因數寫出衝突。';
    }
    return observation+' 比較兩個首閃時刻除以最大公因數 '+solution.g+' 的餘數，判斷能否同時滿足兩個條件。';
   }
   return message+' 用這一秒減去首閃時刻再除以週期，甲餘 '+remainder(x-BigInt(a),BigInt(m))+'，乙餘 '+remainder(x-BigInt(b),BigInt(n))+'。同拍時兩邊都要餘 0。';
  }
  if(code==='notperiod'){
   const gap=nat($('spacing').value);
   const failing=[[m,'甲'],[n,'乙']].filter(([period])=>gap%BigInt(period)!==0n).map(([period,lamp])=>lamp+'的 '+period+' 秒');
   return message+' 你填的間距無法被'+failing.join('與')+'週期整除。請找兩個週期的共同倍數。';
  }
  if(code==='notleast')return message+' 從較大的週期開始列正倍數，找第一個也能被另一個週期整除的數。';
  if(code==='noclash'){
   const divisor=nat($('factor').value);
   return message+' 兩個首閃時刻除以 '+divisor+' 都餘 '+remainder(BigInt(a),divisor)+'。';
  }
  return message;
 }
 $('preset').addEventListener('change',reset);$('replay').addEventListener('click',()=>{reset();root.querySelector('input[name="verdict"]').focus();});
 root.querySelectorAll('input[name="verdict"]').forEach(el=>el.addEventListener('change',switchMode));
 for(const id of ['witness','spacing','factor'])$(id).addEventListener('input',clear);
 $('verify').addEventListener('submit',e=>{e.preventDefault();clear();const p=c(),s=solve(p),v=judge(p,mode(),$('witness').value,$('spacing').value,$('factor').value);
 if(!v.startsWith('pass-')){$('feedback').textContent=feedback(v,p,s);(v==='mode'?root.querySelector('input[name="verdict"]'):['badtime','only-a','only-b','neither'].includes(v)?$('witness'):['badperiod','notperiod','notleast'].includes(v)?$('spacing'):$('factor')).focus();return;}
 success=true;$('feedback').textContent=v==='pass-yes'?'證據成立，兩個條件與最小間距都已核對。':'衝突證據成立，兩盞燈不可能在同一整秒閃光。';
 $('result').hidden=false;$('explanation').textContent=v==='pass-yes'?'你交的第 '+$('witness').value.trim()+' 秒是一次同拍。從第 0 秒開始，首次是 '+s.r+'，之後每隔 '+s.period+' 秒；例如 '+s.r+'、'+(s.r+s.period)+'、'+(s.r+2*s.period)+'。':'以 '+$('factor').value.trim()+' 為共同因數時，甲與乙兩列允許的時刻屬不同餘數類；gcd('+p.m+', '+p.n+') = '+s.g+' 也不能整除首閃時差 '+(p.b-p.a)+'。';draw();});
 $('view').addEventListener('click',()=>{next=!next;draw();});$('result-link').addEventListener('click',()=>{$('plot').focus();});root.hidden=false;reset();
}
