const positions=[[130,31],[190,60],[205,125],[163,177],[97,177],[55,125],[70,60]];
export function stateAt(n) {
  if (!Number.isInteger(n) || n<0 || n>12) throw new RangeError('steps 0–12');
  let points=[1];
  for(let i=1;i<=n;i++)points.push((3*points[i-1])%7);
  const point=points.at(-1), before=points.at(-2), last=n===12;
  const say=n===0?'起點是 1，還沒有按。可以連走十二步，比較兩次回到起點的時刻。':
    '第 '+n+' 步：'+before+' × 3 = '+(before*3)+'，除以 7 餘 '+point+'，落在 '+point+'。'+(n===6?'六步後回到起點。':last?'十二步後又回到起點。':'');
  return {point,xy:positions[point],say,trail:'從起點依序經過：'+points.join('、')+'。'};
}
export function mount(doc) {
  const id=x=>doc.getElementById(x); const lab=id('dial-lab');
  if (!lab) return;
  const advance=id('step'),jump=id('six'),reset=id('reset');
  let n=0;
  function draw(){
    const s=stateAt(n);
    id('marker').setAttribute('cx',s.xy[0]);id('marker').setAttribute('cy',s.xy[1]);
    id('clock-desc').textContent='0 到 6 七格，雙圈標出目前所在的第 '+s.point+' 格。';
    id('dial-result').textContent=s.say;id('trail').textContent=s.trail;
    // Keep focus on the control after the capped twelfth press.
    advance.setAttribute('aria-disabled',String(n>=12));
    jump.setAttribute('aria-disabled',String(n===6));
    reset.setAttribute('aria-disabled',String(n===0));
  }
  advance.addEventListener('click',()=>{if(n<12){n++;draw();}});
  jump.addEventListener('click',()=>{if(n!==6){n=6;draw();}});
  reset.addEventListener('click',()=>{if(n!==0){n=0;draw();}});
  draw();lab.hidden=false;
}
if(typeof document!=='undefined')mount(document);
