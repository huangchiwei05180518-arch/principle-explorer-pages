'use strict';
const MolecularOrbitalModel=(()=>{
 const S=Math.exp(-2)*(1+2+4/3);
 function wave(x,phase){const s=phase==='plus'?1:-1,A=Math.exp(-Math.abs(x+1)),B=Math.exp(-Math.abs(x-1));return(A+s*B)/Math.sqrt(2*(1+s*S))}
 const species={h2p:['H₂⁺',2,1],h2:['H₂',2,0],he2p:['He₂⁺',4,1],he2:['He₂',4,0]};
 function fill(key){const [name,z,charge]=species[key],n=z-charge,b=Math.min(n,2),a=n-b;return{name,z,charge,n,b,a,bo:(b-a)/2}}
 // The two observations are coordinates in x/a, not different points for the two views.
 const Q=1.5, fmt=v=>v===0?'0.000':(v<0?'−':'+')+Math.abs(v).toFixed(3);
 function sample(x,phase){const amplitude=wave(x,phase);return {x,amplitude,density:amplitude**2}}
 function plot(phase,view){
  const amplitude=view==='amp',quantity=amplitude?'波幅':'機率密度',kind=phase==='minus'?'反相':'同相';
  const X=x=>44+49*(x+3),Y=y=>109-79*y,at=x=>{const p=sample(x,phase);return amplitude?p.amplitude:p.density};
  const text=(x,y,s,anchor='middle',cl='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cl}">${s}</text>`;
  const line=(x1,y1,x2,y2,cl)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cl}"/>`;
  const points=Array.from({length:121},(_,i)=>{const x=(i-60)/20;return X(x).toFixed(2)+','+Y(at(x)).toFixed(2)}).join(' ');
  const my=Y(at(0)).toFixed(2),qy=Y(at(Q)).toFixed(2),qx=X(Q);
  return `<svg class="probe-svg" viewBox="0 0 360 230" role="img" aria-label="${kind}組合的${quantity}。右側菱形 Q，x/a=+1.50，${quantity} ${fmt(at(Q))}；中央圓形 M，x/a=0，${quantity} ${fmt(at(0))}。"><title>${kind}・${quantity}沿核軸的截線</title>`+
    text(8,18,'縮放'+quantity,'start','axis-heading')+
    [-1,0,1].map(n=>line(44,Y(n),338,Y(n),n===0?'zero':'grid')+text(36,Y(n)+5,n===1?'+1':n===-1?'−1':'0','end')).join('')+
    [-1,1].map(x=>line(X(x),26,X(x),192,'nucleus')).join('')+
    [-3,-1,0,1,3].map(x=>text(X(x),209,({'-3':'−3','-1':'−1 (A)','0':'0','1':'+1 (B)','3':'+3'})[x])).join('')+
    text(342,226,'位置 x/a','end','axis-heading')+
    `<polyline class="orbit-curve" points="${points}"/>`+
    `<circle data-sample="M" cx="${X(0)}" cy="${my}" r="4.5" class="mark-m"/>`+text(X(0)-7,Number(my)+19,'M','end','label-m')+
    `<path data-sample="Q" transform="translate(${qx} ${qy})" d="M0 -6 6 0 0 6 -6 0Z" class="mark-q"/>`+text(qx+8,Number(qy)+(at(Q)<0?15:-8),'Q','start','label-q')+'</svg>';
 }
 function readPair(phase){
  const q=sample(Q,phase),m=sample(0,phase);
  return `<div class="probe-pair"><div><b>◆ 右側 Q</b><small>x/a = +1.50</small><span>波幅 <b>${fmt(q.amplitude)}</b></span><span>平方後密度 <b>${fmt(q.density)}</b></span></div><div><b>○ 正中 M</b><small>x/a = 0</small><span>波幅 <b>${fmt(m.amplitude)}</b></span><span>平方後密度 <b>${fmt(m.density)}</b></span></div></div>`;
 }
 const explain={minus:'右側 Q 的波幅小於零，但不等於零，平方後仍有密度。只有正中 M 的兩個分量等大相消，波幅和密度才都是零。這條核軸上只有 M 落在節面上。',plus:'改成同相後，正中 M 的兩個分量相加，不再是節點。Q 與 M 都還在原處，改變的是兩個 1s 如何組合。'};
 if(typeof document!=='undefined'){
 const $=k=>document.getElementById(k),phase=$('phase-mode'),view=$('view-mode'),choice=$('probe-guess'),quiz=$('probe-quiz'),explore=$('probe-explore'),heading=$('probe-plot-name');
 // The site-wide enlargement control keeps a reference to this SVG. Update its
 // contents, not the element, so the enlarged picture follows both selectors.
 const paint=(p,v)=>{
  const root=$('waveplot').querySelector('svg'),tpl=document.createElement('template');
  tpl.innerHTML=plot(p,v);const fresh=tpl.content.firstElementChild;
  const desc=document.createElementNS('http://www.w3.org/2000/svg','desc');desc.id='probe-svg-desc';desc.textContent=fresh.getAttribute('aria-label');
  fresh.querySelector('title').id='probe-svg-title';fresh.insertBefore(desc,fresh.children[1]);
  root.setAttribute('aria-label','兩支固定探針的核軸曲線');
  root.setAttribute('aria-labelledby','probe-svg-title probe-svg-desc');
  root.replaceChildren(...fresh.childNodes);
 };
 const draw=()=>{
  const phaseText=phase.value==='minus'?'反相':'同相',viewText=view.value==='amp'?'波幅':'機率密度';
  heading.textContent=phaseText+'・'+viewText;
  paint(phase.value,view.value);
  $('wave-report').innerHTML=readPair(phase.value);
  $('probe-explain').textContent=explain[phase.value];
 };
 const reset=(backToQuestion=false)=>{
  phase.value='minus';view.value='amp';choice.value='';
  explore.hidden=true;quiz.hidden=false;$('probe-live').textContent='';
  $('probe-feedback').hidden=false;$('probe-feedback').textContent='';$('wave-report').replaceChildren();
  $('probe-explain').textContent='';heading.textContent='反相・波幅';
  paint('minus','amp');
  if(backToQuestion)choice.focus();
 };
 quiz.addEventListener('submit',e=>{
  e.preventDefault();if(!choice.value){choice.focus();return}
  $('probe-feedback').textContent=({positive:'你預測 Q 會在零線上方，和密度圖相符。',zero:'你預測 Q 會落在零線上。看看 Q 和 M：在零線上的是 M，不是 Q。',negative:'你預測 Q 仍在零線下。波幅圖是這樣，但換成密度後 Q 到了零線上方。'})[choice.value];
  quiz.hidden=true;explore.hidden=false;phase.value='minus';view.value='density';draw();
  $('probe-result-title').focus();
 });
 phase.addEventListener('change',()=>{$('probe-feedback').hidden=phase.value!=='minus';draw();$('probe-live').textContent=heading.textContent+'。右側 Q 與正中 M 的兩種讀值已更新。'});
 view.addEventListener('change',()=>{draw();$('probe-live').textContent=heading.textContent+'。讀值保留在原來兩個位置。'});
 $('probe-reset').addEventListener('click',()=>reset(true));
 reset();$('wave-lab').hidden=false;
 const clear=()=>{$('fill-report').textContent='';$('diagram').hidden=true};
 $('species').addEventListener('change',()=>{$('guess').value='';clear()});$('guess').addEventListener('change',clear);
 $('reveal').addEventListener('click',()=>{const g=$('guess').value;if(g===''){clear();$('fill-report').textContent='先選一個鍵級預測，再檢查填入結果。';return}
  const m=fill($('species').value),ar=n=>['空軌域','↑','↑↓'][n];
  $('fill-report').textContent=(Number(g)===m.bo?'預測正確。':'重新清點：')+m.name+' 有 '+m.z+' − '+m.charge+' = '+m.n+' 顆電子，成鍵 '+m.b+' 顆、反鍵 '+m.a+' 顆，因此鍵級 ('+m.b+'−'+m.a+')/2 = '+m.bo+'。';
  $('high').textContent=ar(m.a);$('high').setAttribute('aria-label',m.a+' 顆反鍵電子');$('low').textContent=ar(m.b);$('low').setAttribute('aria-label',m.b+' 顆成鍵電子');$('diagram').hidden=false;
 });$('fill-lab').hidden=false
 }
 return {S,wave,fill,Q,sample,fmt,plot,readPair,explain}
})();
if(typeof module==='object'&&module.exports)module.exports=MolecularOrbitalModel;
