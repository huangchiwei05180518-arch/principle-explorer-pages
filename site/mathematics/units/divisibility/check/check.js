// Entirely local; native radio decisions and optional worked notes exist in the HTML.
(()=>{
 const sections=[...document.querySelectorAll('.rd-case')],out=document.querySelector('#tally');
 if(!out||!sections.length)return;
 const records=new Map();
 function update(){const complete=[...records.values()].filter(a=>a.every(Boolean)).length;out.textContent='已核對 '+records.size+'／'+sections.length+' 張工單，其中 '+complete+' 張的兩個判斷均成立。';}
 for(const sec of sections){
   const groups=[...sec.querySelectorAll('fieldset')],controls=sec.querySelector('.actions'),notice=sec.querySelector('.notice'),response=sec.querySelector('.feedback'),proof=sec.querySelector('.solution'),links=[...proof.querySelectorAll('nav a')],sets=groups.map(g=>[...g.querySelectorAll('input')]);
   const clear=()=>{records.delete(sec);response.replaceChildren();response.hidden=true;proof.open=false;proof.hidden=true;notice.textContent='';update();};
   sets.flat().forEach(r=>r.addEventListener('change',clear));
   sec.querySelector('.reset').addEventListener('click',()=>{sets.flat().forEach(r=>r.checked=false);clear();notice.textContent='已清除本案，可以從第一個判斷重做。';sets[0][0].focus();});
   sec.querySelector('.check').addEventListener('click',()=>{
      const selected=sets.map(list=>list.find(r=>r.checked));
      const missing=selected.findIndex(r=>!r);
      if(missing>=0){clear();notice.textContent='請先完成判斷 '+(missing+1)+'，再核對。';sets[missing][0].focus();return;}
      const marks=selected.map(r=>r.dataset.right==='yes');records.set(sec,marks);update();response.replaceChildren();
      selected.forEach((r,i)=>{const p=document.createElement('p'),label=document.createElement('strong');label.textContent='判斷 '+(i+1)+(marks[i]?' 成立。':' 需要再想。');p.append(label,' '+r.dataset.why);if(!marks[i])p.append(' ',links[i].cloneNode(true));response.append(p);});
      response.hidden=false;proof.hidden=false;notice.textContent=marks.every(Boolean)?'兩個判斷都成立。可展開完整解法，對照你的推理。':'已核對；先看需要再想的步驟，也可選擇展開完整解法。';
   });
   controls.hidden=false;proof.hidden=true;
 }
 out.hidden=false;update();
})();
