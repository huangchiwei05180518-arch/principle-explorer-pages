// Local enhancement only. Native disclosure, per-option explanations, proof and precise rereads work without JS.
(()=>{const cases=[...document.querySelectorAll('.rd-case')],out=document.getElementById('rd-tried');if(!cases.length||!out)return;
 function refresh(){const n=cases.filter(c=>c.querySelector('details.option[open]')).length;out.textContent='目前展開 '+n+'／'+cases.length+' 案的判斷；可隨時更換。';}
 for(const c of cases){const options=[...c.querySelectorAll('details.option')];for(const opt of options)opt.addEventListener('toggle',()=>{
   if(opt.open){for(const other of options)if(other!==opt&&other.open)other.open=false;}
   else {const proof=opt.querySelector('details.proof');if(proof?.open)proof.open=false;}
   refresh();
 });}refresh();out.hidden=false;
})();
