const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
const tx=(x,y,s,attrs='')=>`<text x="${x}" y="${y}" ${attrs}>${esc(s)}</text>`;
const line=(d,c,attrs='')=>`<path d="${d}" fill="none" stroke="${c}" ${attrs}/>`;
const rect=(x,y,w,h,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
const ink='#193a32',warm='#963e21';
export function editableScanWaveform(trace,{index=0,full=false,fault=false}={}){
 if(!trace?.length||!trace[index]||!Number.isInteger(index))throw Error('沒有可顯示的掃描結果');
 const start=full?0:Math.floor(index/8)*8, rows=trace.slice(start,full?trace.length:start+8);
 const count=trace[0].good.before.length,L=143,cw=78,top=80,rh=38,width=Math.max(365,L+cw*rows.length+12);
 const tracks=[['SE',f=>f.good.mode==='shift'?1:0],['SI',f=>f.good.mode==='shift'?f.good.after[0]:null]];
 const append=(key,label)=>{for(let i=0;i<count;i++)tracks.push([label+' Q'+(i+1),f=>[f[key].before[i],f[key].after[i]]]);tracks.push([label+' SO（拍前）',f=>f[key].serialOut]);};
 append('good','正常');if(fault)append('faulty','故障');
 const height=top+tracks.length*rh+14;
 let out=rect(0,0,width,height,'fill="#fffdf7"')+tx(12,24,'目前電路｜掃描波形','font-size="17" font-weight="700"')+
 tx(12,44,'中央虛線：理想更新邊緣。X：未知；—：本拍不適用。');
 const mid=label=>label+' text-anchor="middle"';
 const signal=(x,y,w,v,color)=>{
  const level=v===1?y+3:v===0?y+16:y+10;
  return line('M'+x+' '+level+'h'+w,color,v===0||v===1?'stroke-width="2"':'stroke-dasharray="3 3"')+
   tx(x+w/2,y+30,v??'—',mid('font-size="11"'));
 };
 tracks.forEach(([name],i)=>{out+=tx(12,top+i*rh+16,name);});
 rows.forEach((f,i)=>{
  const k=start+i,x=L+i*cw,selected=k===index;
  if(selected)out+=rect(x,51,cw,height-57,'fill="#e3f1e9" stroke="#658879"');
  out+=tx(x+cw/2,67,'第 '+f.good.cycle+' 拍 '+(f.good.mode==='shift'?'掃移':'擷取'),mid('font-size="11" '+(selected?'font-weight="700"':'')));
  out+=line('M'+(x+cw/2)+' 70V'+(height-12),'#9baaa1','stroke-dasharray="3 4"');
  tracks.forEach(([name,get],j)=>{
   const value=get(f),y=top+j*rh,color=name.startsWith('故障')?warm:ink;
   if(Array.isArray(value)){
    out+=signal(x+3,y,cw/2-3,value[0],color)+signal(x+cw/2,y,cw/2-3,value[1],color);
    if(value.every(v=>v===0||v===1)&&value[0]!==value[1])out+=line('M'+(x+cw/2)+' '+(y+3)+'v13',color,'stroke-width="2"');
   }else out+=signal(x+3,y,cw-6,value,color);
  });
  if(f.observed&&fault)out+=tx(x+cw/2,height-3,'SO 不同',mid('font-size="11" fill="'+warm+'"'));
 });
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="使用目前電路的理想數位掃描波形" font-family="system-ui,sans-serif" font-size="13" fill="${ink}">${out}</svg>`;
}
