export function sampleNear(times, value){
  let lo=0, hi=times.length-1;
  while(lo<hi){const m=(lo+hi)>>1;if(times[m]<value)lo=m+1;else hi=m;}
  return lo>0&&value-times[lo-1]<=times[lo]-value?lo-1:lo;
}
export function crossings(times, volts, level, direction, start, end){
  const found=[];
  for(let i=1;i<times.length;i++){
    const u=volts[i-1], v=volts[i];
    if(!Number.isFinite(u)||!Number.isFinite(v))continue;
    if(direction==='rise'?u<level&&v>=level:u>level&&v<=level){
      const t=times[i-1]+(level-u)/(v-u)*(times[i]-times[i-1]);
      if(t>=start&&t<=end)found.push(t);
    }
  }
  return found;
}
export function mountWaveMeasure(host,{x:times,rows},state){
  if(!times.length||!rows.length)return;
  const el=document.createElement('fieldset');
  el.className='wave-measure';
  el.innerHTML='<legend>波形量測</legend><div class="wave-measure-row"><label>游標 A <input aria-label="游標 A" type="range"></label><label>游標 B <input aria-label="游標 B" type="range"></label><output aria-live="polite"></output></div><details><summary>量測傳播延遲</summary><div class="wave-measure-row"><label>起點訊號 <select></select></label><label>起點方向 <select><option value="rise">上升</option><option value="fall">下降</option></select></label><label>終點訊號 <select></select></label><label>終點方向 <select><option value="fall">下降</option><option value="rise">上升</option></select></label><label>門檻（V） <input type="number" step="0.01" min="0" max="1.8"></label></div><p>在 A、B 之間，兩個指定方向各需恰好穿過門檻一次，且終點不得早於起點。讀值由相鄰取樣估算。</p><output aria-live="polite"></output></details>';
  host.querySelector('.plot').after(el);
  const svg=host.querySelector('.plot svg'), ns='http://www.w3.org/2000/svg';
  const cursors=[...el.querySelectorAll('input[type=range]')];
  const readouts=el.querySelectorAll('output'), details=el.querySelector('details');
  const sel=el.querySelectorAll('select'), threshold=el.querySelector('input[type=number]');
  cursors.forEach((r,i)=>{r.min='0';r.max=String(times.length-1);r.value=String(sampleNear(times,state.t?.[i]??[3,5][i]));});
  for(const [i,k] of [[0,'from'],[2,'to']]){
    for(const row of rows){const o=document.createElement('option');o.textContent=row.name;o.value=row.id;sel[i].append(o);}
    sel[i].value=rows.some(r=>r.id===state[k])?state[k]:rows[i===0?0:rows.length-1].id;
  }
  sel[1].value=state.fromDir??'rise';sel[3].value=state.toDir??'fall';threshold.value=state.level??'0.9';
  details.open=!!state.open;details.ontoggle=()=>{state.open=details.open;};
  const marks=cursors.map((_,i)=>{
    const l=document.createElementNS(ns,'line'),t=document.createElementNS(ns,'text');
    l.setAttribute('stroke',i?'#8b4216':'#264c9b');if(i)l.setAttribute('stroke-dasharray','5 3');
    l.setAttribute('stroke-width','2');l.setAttribute('y1','8');l.setAttribute('y2',String(8+57*rows.length));
    t.textContent=i?'B':'A';t.setAttribute('y','18');t.setAttribute('fill',i?'#8b4216':'#264c9b');
    t.setAttribute('font-weight','700');svg.append(l,t);return [l,t];
  });
  const fmt=t=>t.toFixed(3)+' ns';
  function refresh(){
    state.t=cursors.map(r=>times[Number(r.value)]);
    const [a,b]=state.t, start=Math.min(a,b), end=Math.max(a,b);
    marks.forEach(([l,t],i)=>{const x=144+state.t[i]/7*544;l.setAttribute('x1',x);l.setAttribute('x2',x);t.setAttribute('x',Math.min(705,x+5));cursors[i].setAttribute('aria-valuetext',fmt(state.t[i]));});
    readouts[0].textContent='A '+fmt(a)+' · B '+fmt(b)+' · Δt '+fmt(end-start);
    [state.from,state.fromDir,state.to,state.toDir]=Array.from(sel,s=>s.value);
    state.level=threshold.value;
    const level=threshold.valueAsNumber;
    if(!Number.isFinite(level)||level<0||level>1.8){readouts[1].textContent='請輸入 0 到 1.8 V 的門檻。';return;}
    const f=rows.find(r=>r.id===state.from),s=rows.find(r=>r.id===state.to);
    const u=crossings(times,f.values,level,state.fromDir,start,end),v=crossings(times,s.values,level,state.toDir,start,end);
    readouts[1].textContent=u.length!==1||v.length!==1?'區間內穿越點：起點 '+u.length+' 個，終點 '+v.length+' 個。請調整游標或方向。':v[0]<u[0]?'終點比起點早，請確認方向或選取區間。':'起點 '+fmt(u[0])+' · 終點 '+fmt(v[0])+' · 傳播延遲 '+fmt(v[0]-u[0]);
  }
  el.addEventListener('input',refresh);el.addEventListener('change',refresh);
  let drag=-1;
  function move(e){const ctm=svg.getScreenCTM();if(!ctm)return;const t=(new DOMPoint(e.clientX,e.clientY).matrixTransform(ctm.inverse()).x-144)*7/544;if(drag<0)drag=Math.abs(t-state.t[0])<Math.abs(t-state.t[1])?0:1;cursors[drag].value=String(sampleNear(times,t));refresh();}
  svg.addEventListener('pointerdown',e=>{if(e.button!==0||e.pointerType==='touch')return;move(e);svg.setPointerCapture(e.pointerId);});
  svg.addEventListener('pointermove',e=>{if(drag>=0&&svg.hasPointerCapture(e.pointerId))move(e);});
  svg.addEventListener('lostpointercapture',()=>{drag=-1;});
  refresh();
}
