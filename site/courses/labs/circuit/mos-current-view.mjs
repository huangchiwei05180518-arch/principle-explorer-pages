const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function currentChart({t,traces}){
 const rows=traces.filter(q=>q.unit==='µA');
 if(!rows.length)return '';
 const end=t.at(-1)*1e9, mag=rows.reduce((m,row)=>row.values.reduce((u,v)=>Math.max(u,Math.abs(v)),m),1);
 const y=v=>(128-v/mag*71).toFixed(2), x=i=>(71+t[i]*1e9/end*530).toFixed(2);
 const palette=['#1d614d','#914722','#394a97','#735089'];
 const tx=(a,b,s)=>`<text x="${a}" y="${b}">${esc(s)}</text>`;
 const caption=rows.map((r,i)=>`<span style="display:inline-block;margin-right:1rem;color:${palette[i%4]}">${i+1}. ${esc(r.name)} (µA)</span>`).join('');
 const points=values=>{
  const indexes=[0], stride=Math.max(1,Math.ceil(values.length/500));
  for(let i=1;i<values.length-1;i+=stride){
   let lo=i,hi=i;
   for(let j=i+1;j<Math.min(i+stride,values.length-1);j++){
    if(values[j]<values[lo])lo=j;
    if(values[j]>values[hi])hi=j;
   }
   indexes.push(...(lo===hi?[lo]:lo<hi?[lo,hi]:[hi,lo]));
  }
  indexes.push(values.length-1);
  return indexes.map((i,j)=>(j?'L':'M')+x(i)+' '+y(values[i])).join(' ');
 };
 const drawn=rows.map((q,i)=>`<path d="${points(q.values)}" stroke="${palette[i%4]}" stroke-dasharray="${i===0?'none':[4+(i%4)*2,2+(i%3)*2].join(' ')}" stroke-width="2" fill="none"/>`).join('');
 return `<figure><figcaption><strong>電壓源電流</strong>｜由電壓源正端流入電路為正。<br>${caption}</figcaption><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 225" style="width:100%;height:auto" role="img" aria-label="實際 ngspice 電壓源電流波形" font-family="system-ui" font-size="14"><rect width="640" height="225" fill="#fffdf7" rx="8"/><path d="M71 57V199H601 M71 128H601" stroke="#aebcb1" fill="none"/>${tx(10,46,'µA')}${tx(4,63,mag.toPrecision(3))}${tx(52,133,0)}${tx(4,203,(-mag).toPrecision(3))}${tx(71,219,0)}${tx(566,219,end.toPrecision(3)+' ns')}${drawn}</svg></figure>`;
}
