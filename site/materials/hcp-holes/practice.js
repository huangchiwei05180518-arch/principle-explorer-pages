(function(root,factory){const x=factory();if(typeof module==='object'&&module.exports)module.exports=x;else root.HcpPractice=x;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const number=s=>{const [n,d=1]=String(s).split('/').map(Number);return n/d};
  // The anonymous practice order is deliberately independent of the named catalogue.
  const order=[4,0,2,5,3,1],names=['甲','乙','丙','丁','戊','己'];
  const label=h=>h.kind==='octa'?'八面體孔':'四面體孔',coord=p=>'('+p.join(', ')+')';
  function rows(h){
    return h.neighbors.map(p=>{
      const [u,v,w]=p.map(number),b=(Math.round(w*2)%2+2)%2===1;
      const k=[Math.round(u-(b?2/3:0)),Math.round(v-(b?1/3:0)),Math.round(w-(b?.5:0))];
      return {p,layer:w>number(h.fractional[2])?'upper':'lower',basis:b?'B':'A',base:b?'(2/3, 1/3, 1/2)':'(0, 0, 0)',k,cross:k.some(v=>v!==0)};
    });
  }
  function counts(h){const r=rows(h),u=r.filter(p=>p.layer==='upper').length;return {upper:u,lower:r.length-u,total:r.length}}
  function summary(h){const c=counts(h);return '上層 '+c.upper+' 顆、下層 '+c.lower+' 顆，共 '+c.total+' 顆等距最近鄰，所以是'+label(h)+'。'}
  function why(h){
    const r=rows(h).find(x=>x.cross);return '以 0 ≤ u,v,w < 1 的半開原胞記帳。例：'+r.basis+' 層的 '+coord(r.p)+' = '+r.base+' + '+coord(r.k)+'，是由原胞母原子平移來的鄰居。框線只是記帳邊界；越過邊界（或落在由鄰胞負責的邊上），不會改變它與孔的距離。不要把平移量抹去，或把不同位置的原子合成一顆。';
  }
  function table(h){
    const body=rows(h).map((r,i)=>'<tr><td>'+(i+1)+' · '+(r.layer==='upper'?'上':'下')+' · '+r.basis+'</td><td>'+coord(r.p)+'</td><td>'+coord(r.k)+'<br>'+(r.cross?'鄰胞':'原胞')+'</td><td>'+h.d2_over_a2+'</td></tr>').join('');
    return '<div class="tablewrap"><table><caption>孔中心 '+coord(h.fractional)+'；理想 c/a = √(8/3)。逐顆驗算，不把跨胞原子截掉。</caption><thead><tr><th scope="col">點／層</th><th scope="col">原子分率座標</th><th scope="col">整數平移</th><th scope="col">d²/a²</th></tr></thead><tbody>'+body+'</tbody></table></div>';
  }
  // A single original oblique view retains all true nearest-neighbour segments; projected lengths need not match.
  function oblique(h){
    const pr=p=>{let [u,v,w]=p.map(number);return [u-v/2+.42*w,-.78*v-1.57*w]};
    const c=pr(h.fractional),ne=rows(h),raw=[c,...ne.map(r=>pr(r.p))];
    const xs=raw.map(p=>p[0]),ys=raw.map(p=>p[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
    const scale=Math.min(208/(xmax-xmin||1),150/(ymax-ymin||1)),to=p=>[+(140+(p[0]-(xmin+xmax)/2)*scale).toFixed(2),+(84+(p[1]-(ymin+ymax)/2)*scale).toFixed(2)],xy=raw.map(to),[x,y]=xy[0];
    const lines=xy.slice(1).map(([a,b])=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="#77937a" stroke-width="2"/>').join('');
    const halo=(a,b,r)=>r.cross?'<circle cx="'+a+'" cy="'+b+'" r="10" fill="none" stroke="#99712b" stroke-width="1.3" stroke-dasharray="3 2"/>':'';
    const nodes=xy.slice(1).map(([a,b],i)=>halo(a,b,ne[i])+'<circle cx="'+a+'" cy="'+b+'" r="8" fill="'+(ne[i].layer==='upper'?'#705797':'#21647d')+'"/><text x="'+a+'" y="'+(b+3.5)+'" text-anchor="middle" style="font:700 10.5px system-ui;fill:white">'+(i+1)+'</text>').join('');
    return '<svg viewBox="0 0 280 170" role="img" aria-label="孔與所有等距最近鄰的斜向投影；各原子編號對應下表"><title>孔與等距最近鄰</title>'+lines+nodes+'<circle cx="'+x+'" cy="'+y+'" r="7" fill="#b65c28" stroke="#813610"/><text x="'+x+'" y="'+(y+3.5)+'" text-anchor="middle" style="font:700 10px system-ui;fill:white">P</text></svg><p class="hp-legend">P 是孔。線段連到真實三維中等距的鄰居；投影線長可以不一樣，也不是化學鍵。編號對應下表。虛線外環的點歸鄰胞。</p><details><summary>我找到了：核對哪些點來自鄰胞</summary><p>第 '+ne.flatMap((r,i)=>r.cross?[i+1]:[]).join('、')+' 號歸鄰胞；可逐列確認整數平移不是 (0, 0, 0)。</p></details>';
  }
  function panel(h,map,revealed){
    return ['upper','lower'].map(k=>{const side=k==='upper'?'上層':'下層';return '<div class="hp-layer"><h4>'+side+'</h4><svg viewBox="'+map.viewBox+'" role="img">'+map.render(h,k,revealed)+'</svg></div>'}).join('');
  }
  function install(d,w,sites,map){
    const $=k=>d.getElementById(k),lab=$('hole-lab');if(!lab||!sites||!map)return;
    const between=(x)=>x!==''&&Number.isInteger(+x)&&+x>=0&&+x<=6;
    const upper=$('guess'),lower=$('guessLower'),caseSelect=$('practiceCase'),status=$('feedback'),proof=$('practiceProof');
    const demo=$('demonstration'),practice=$('holePractice'),modeP=$('practiceMode'),modeD=$('demoMode'),catalog=$('hole');
    let i=0,revealed=false,isPractice=true;
    const current=()=>sites[order[i]];
    function problem(clearValues,notice){
      revealed=false;if(clearValues)upper.value=lower.value='';
      const h=current();$('casePrompt').textContent='孔位'+names[i]+'：只看孔與上下兩層的母原子。';
      $('practiceLayers').innerHTML=panel(h,map,false);
      status.textContent=notice||'';proof.hidden=true;proof.replaceChildren();
      $('check').textContent='核對上下層並揭曉';
    }
    function submit(){
      if(!between(upper.value)||!between(lower.value)){status.textContent='先為上層和下層各選一個數，再核對。';(!between(upper.value)?upper:lower).focus();return}
      const h=current(),c=counts(h),ok=+upper.value===c.upper&&+lower.value===c.lower;
      status.textContent=(ok?'兩層都找對了。':'你選了上層 '+upper.value+'、下層 '+lower.value+'；核對圖中被圈起的原子。')+' '+summary(h);
      $('practiceLayers').innerHTML=panel(h,map,true);proof.hidden=false;
      proof.innerHTML='<h4>哪個鄰居跨了晶胞？</h4><p>先在兩幅圖中找出外框不同的最近點，再對照下表「整數平移」不為零的列。</p><p>'+why(h)+'</p><h4>立體斜視與完整座標</h4>'+oblique(h)+table(h);
      revealed=true;
    }
    function demoDraw(){
      const h=sites[+catalog.value||0];$('hole-status').textContent=summary(h)+' 孔中心 '+coord(h.fractional)+'，d²/a² = '+h.d2_over_a2+'。';
      $('demoLayers').innerHTML=panel(h,map,true);$('neighbor-view').innerHTML=oblique(h);$('demoWhy').textContent=why(h);$('neighbors').innerHTML=table(h);
    }
    function mode(on){
      isPractice=on;practice.hidden=!on;demo.hidden=on;modeP.setAttribute('aria-pressed',String(on));modeD.setAttribute('aria-pressed',String(!on));
      if(on){problem(true,'');}else{proof.hidden=true;status.textContent='';demoDraw()}
    }
    caseSelect.addEventListener('change',()=>{i=+caseSelect.value;problem(true,'已換孔位，請重新判斷兩層。')});
    for(const el of [upper,lower])el.addEventListener('change',()=>{if(revealed)problem(false,'已改答案，請再次核對。');else status.textContent=''});
    $('check').addEventListener('click',submit);$('retryHole').addEventListener('click',()=>problem(true,'同一孔位已重設，先自己數兩層。'));
    modeP.addEventListener('click',()=>{if(!isPractice)mode(true)});modeD.addEventListener('click',()=>{if(isPractice)mode(false)});
    catalog.addEventListener('change',demoDraw);
    const legacyDemo=['hole','neighbor-view','hole-status','neighbors'];const legacyPractice=['guess','check','feedback'];
    const follow=()=>{const id=w.location.hash.slice(1);if(legacyDemo.includes(id)){mode(false);$(id).scrollIntoView({block:'nearest'})}else if(legacyPractice.includes(id)){if(!isPractice)mode(true);$(id).scrollIntoView({block:'nearest'})}};
    mode(true);$('holeJS').hidden=false;w.addEventListener('hashchange',follow);if(w.location.hash)w.requestAnimationFrame(follow);
  }
  return {order,names,rows,counts,summary,why,table,oblique,panel,install};
});
