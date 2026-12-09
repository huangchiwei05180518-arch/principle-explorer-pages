const mod = (a,m) => ((a % m) + m) % m;

// Table entries are computed independently of the printed map used without JavaScript.
export function readCopy(u, v) {
  const a = mod(3 + u, 4), b = mod(1 + v, 6);
  const possible = mod(b-a, 2) === 0;
  const witness = Array.from({length:12}, (_,i)=>i).find(x=>x%4===a && x%6===b);
  return {a,b,possible,witness,changed:a!==3||b!==1};
}
export function explain(u, v, guess) {
  const {a,b,possible,witness,changed} = readCopy(u,v);
  const verdict=(guess===possible?'判斷正確。':'再看兩欄的奇偶。')+'抄本是（'+a+'，'+b+'）。';
  if (!possible) return verdict+'兩欄一奇一偶，不可能出自同一人數；能確定有矛盾，不能單憑抄本判定哪一盤錯。';
  if (!changed) return verdict+'兩欄都沒改；7 人確實給出這組讀數。抄本本身只告訴你它相容。';
  return verdict+'兩欄同奇偶，'+witness+' 人就會給這組讀數。它已不同於原單，核對兩欄卻不會報錯。';
}
export function mount(doc) {
  const form=doc.getElementById('bench'), paper=doc.getElementById('paper'),
    a=doc.getElementById('shift-a'), b=doc.getElementById('shift-b'), out=doc.getElementById('feedback');
  if(!form||!paper||!a||!b||!out) return;
  function reset() {for(const r of form.querySelectorAll('input[name="guess"]')) r.checked=false;out.textContent='';}
  a.addEventListener('change',reset); b.addEventListener('change',reset);
  form.addEventListener('change',e=>{if(e.target.name==='guess') out.textContent='';});
  form.addEventListener('submit',e=>{e.preventDefault();const r=form.querySelector('input[name="guess"]:checked');if(!r)return;out.textContent=explain(Number(a.value),Number(b.value),r.value==='yes');});
  form.hidden=false;paper.hidden=true;
}
if(typeof document!=='undefined') mount(document);
