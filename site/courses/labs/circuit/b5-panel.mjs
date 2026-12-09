import {b5Project,observeArray,setOperand,signals} from './b5-project.mjs?v=u7-4bit-1';
export function mountB5(host,enabled,{current,update,replace}){
 if(!enabled)return {refresh(){}};
 host.hidden=false;
 host.innerHTML=`<section class="card"><h2>B5｜可編輯的 2×2 無號陣列</h2><p>這是獨立範例，不會覆蓋原專案。先選 A、B，再到下方電路圖改接線，觀察實際輸出。</p>
 <div class="bar"><label>輸入 A <select data-a></select></label><label>輸入 B <select data-b></select></label>
 <button type="button" data-reset>還原 B5 接線</button> <a href="../workspace/?course=digital-ic&amp;lab=b5">4×4 教材逐線與其他模式</a></div>
 <p data-values aria-live="polite"></p><p data-topology></p><p data-signals></p></section>`;
 const q=s=>host.querySelector(s);
 for(const k of ['A','B']){
   const el=q('[data-'+k.toLowerCase()+']');
   el.add(new Option('未接',''));
   for (let n=0;n<4;n++)el.add(new Option(n+'（'+n.toString(2).padStart(2,'0')+'）',n));
   el.onchange=()=>update(p=>setOperand(p,k,el.value===''?NaN:Number(el.value)),'已更新 '+k+'；重新讀取目前電路。');
 }
 q('[data-reset]').onclick=()=>replace(b5Project(),'已還原 B5 接線，可用「復原上一步」。');
 const names={p00:'A0×B0',p01:'A0×B1',p10:'A1×B0',p11:'A1×B1',s1:'低位和',c1:'低位進位',s2:'高位和',c2:'高位進位'};
 return {refresh(){
   const v=observeArray(current());
   for(const k of ['A','B']){
     const sel=q('[data-'+k.toLowerCase()+']');
     sel.value=v[k]??'';sel.disabled=v[k]===null;sel.options[0].disabled=true;
   }
   q('[data-values]').textContent=v.P===null?'目前無法讀到 P：'+v.reason:
     '實際 P（Y3→Y0）：'+v.P.toString(2).padStart(4,'0')+'（'+v.P+'）'+(v.A!==null&&v.B!==null?'；數學參考 A×B：'+v.A*v.B:'');
   q('[data-topology]').textContent=v.canonical?'目前接線和原始 2×2 範例相同。':'目前接線或元件不同於原始 2×2；P 依改過的電路讀取。';
   q('[data-signals]').textContent=signals.map(id=>(v.canonical?names[id]:id)+' '+(v.internal[id]??'—')).join(' · ');
 }};
}
