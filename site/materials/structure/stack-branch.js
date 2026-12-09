'use strict';
(function () {
  const states={
    none:{which:null,summary:'第二層已放好，第三層還沒放。先找出共用一條邊的兩個三角凹槽，任選一個試試。',signature:'A · B · ？'},
    above:{which:'A',seq:'ABABAB',signature:'A · B · A',summary:'第 3 層回到第 1 層的水平位置：從上方看，第三層的球心和 A 對齊，卻在不同高度。這三層記作 ABA。若持續重複 ABAB…，便是六方最密堆積（HCP）。'},
    hollow:{which:'C',seq:'ABCABC',signature:'A · B · C',summary:'第 3 層的球心落在另一組凹槽，俯視既不和 A 對齊，也不和 B 對齊。把這一組新位置叫作 C，三層記作 ABC。若持續重複 ABCABC…，便是立方最密堆積（CCP），對同種球就是面心立方結構（FCC）。'}
  };
  const localAnchors=new Set(['sequence','layer','stackSvg','stackResult']);
  function install(d,w,map){
    const $=id=>d.getElementById(id), root=$('stack-workbench');
    if(!root||!map)return;
    const figure=$('branchSvg'), prompt=$('branchResult'), signature=$('stackSignature'), deeper=$('stackAdvanced'), extra=$('branchConsequences'), buttons=[...root.querySelectorAll('[data-third]')], reset=$('resetStack');
    let chosen='none';
    const legacy=()=>localAnchors.has(w.location.hash.slice(1));
    const show=(key,jump=false)=>{
      if(!Object.hasOwn(states,key))return;
      chosen=key;const s=states[key], picked=!!s.which;
      figure.innerHTML=map.render(s.which);figure.setAttribute('aria-label',s.which==='A'?'第三層球心回到第一層的水平位置':s.which==='C'?'第三層球心落在另一組凹槽':'俯視兩層球心與第二層的兩個相鄰三角凹槽');signature.textContent=s.signature;
      prompt.textContent=s.summary;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.third===key)));
      reset.setAttribute('aria-disabled',String(!picked));
      deeper.hidden=!picked;deeper.open=false;extra.hidden=!picked;
      const seq=$('sequence'), layer=$('layer');seq.value=s.seq||states.above.seq;layer.value=picked?'3':'2';seq.dispatchEvent(new Event('change'));
      if(jump&&legacy()&&picked){deeper.open=true;$(w.location.hash.slice(1)).scrollIntoView({block:'nearest'})}
    };
    buttons.forEach(b=>b.addEventListener('click',()=>show(b.dataset.third,true)));
    reset.addEventListener('click',()=>{if(chosen!=='none')show('none')});
    const goHash=()=>{if(!legacy())return;if(chosen==='none')root.scrollIntoView({block:'start'});else{deeper.open=true;$(w.location.hash.slice(1)).scrollIntoView({block:'nearest'})}};
    w.addEventListener('hashchange',goHash);
    show('none');root.classList.add('branch-ready');if(legacy())w.requestAnimationFrame(goHash);
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={states,install};
  if(typeof document!=='undefined')install(document,window,window.StackMap);
})();
