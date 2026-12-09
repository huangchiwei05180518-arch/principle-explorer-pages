const cards=Array.from({length:12},(_,i)=>i+1);
export function classify(step,n){
  if(![0,1,2].includes(step)||!Number.isInteger(n)||n<1||n>12)throw new RangeError('card or step out of range');
  if(step>=1&&n%2===0)return 'even';
  if(step===2&&n%3===0)return 'three';
  return step===2?'keep':'undecided';
}
export function findings(step,guess){
  if(step===0)return '尚未劃牌。可以先選張數，再逐步核對。';
  if(step===1)return '第一輪：劃去六張偶數牌，還有 1、3、5、7、9、11。先找找它們之中還有誰和 12 共用因數 3。';
  if(step!==2)throw new RangeError('step out of range');
  const kept=cards.filter(n=>classify(step,n)==='keep');
  let feedback='';
  if(guess!==''){
    if(!Number.isInteger(guess)||guess<0||guess>12)throw new RangeError('invalid prediction');
    feedback=guess===kept.length?'你的預測也是四張。':guess===6?'你預測六張：六是第一輪的張數，要再扣掉 3、9。':guess===11?'你預測十一張：只刪去 0 適用於質數鐘面，12 還有因數 2、3。':'你預測 '+guess+' 張。檢查自己的名單：1 要留，已劃過的 6、12 不重複扣。';
  }
  return '第二輪：新劃去 3、9。打勾的是留下的 '+kept.join('、')+'，共 '+kept.length+' 張。'+feedback;
}
export function mount(doc){
  const el=(id)=>doc.getElementById(id);
  const tray=el('tray-controls'),pick=el('guess'),advance=el('advance'),restart=el('restart'),receipt=el('receipt'),tiles=Array.from(doc.querySelectorAll('#tiles li'));
  if(!tray||!pick||!advance||!restart||!receipt||tiles.length!==12)return;
  let step=0;
  function render(){
    for(let i=0;i<tiles.length;i++){
      const n=i+1,code=classify(step,n),out=code==='even'||code==='three';
      tiles[i].className=out?'out':code==='keep'?'keep':'';
      const why=code==='even'?'已劃去，2 的倍數':code==='three'?'已劃去，3 的倍數':code==='keep'?'留下，可逆':step===1?'等待檢查 3 的倍數':'尚未劃牌';
      tiles[i].setAttribute('aria-label',n+' 號：'+why);
    }
    pick.disabled=step!==0;advance.setAttribute('aria-disabled',String(step===2));
    advance.textContent=['劃去 2 的倍數','再劃去 3 的倍數','已完成兩輪'][step];
    receipt.textContent=findings(step,pick.value===''?'':Number(pick.value));
  }
  advance.addEventListener('click',()=>{if(step<2){++step;render();}});
  restart.addEventListener('click',()=>{step=0;pick.value='';render();pick.focus();});
  render();tray.hidden=false;
}
if(typeof document!=='undefined')mount(document);
