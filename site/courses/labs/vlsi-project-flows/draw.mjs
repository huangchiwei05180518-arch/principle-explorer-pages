import {waterfall,spiral} from './models.mjs';
const ink='#123b32', wire='#317569', card='#fff', paper='#f3f9f5';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const txt=(s,x,y,fs=14,w=400,anchor='middle')=>`<text x="${x}" y="${y}" font-size="${fs}" font-weight="${w}" text-anchor="${anchor}">${esc(s)}</text>`;
const rect=(x,y,w,h,fill=card,border='#a0c0b0',r=8)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${border}"/>`;
const edge=(d,both=false,color=wire)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="1.7"${both?' marker-start="url(#tip)"':''} marker-end="url(#tip)"/>`;
function wrap(w,h,title,body){
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><defs><marker id="tip" viewBox="0 0 9 8" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto-start-reverse"><path d="M0 0l9 4-9 4z" fill="${wire}"/></marker></defs>${rect(1,1,w-2,h-2,paper,'#d2e3d7',12)}<g font-family="system-ui,sans-serif" fill="${ink}">${body}</g></svg>`;
}
export function drawWaterfall(){
 const ys=[49,99,149,199,249,299,349,399];
 let b=txt('瀑布式設計：逐階交接',175,29,17,700);
 b+=waterfall.stages.map(([k,s],i)=>`<g data-stage="${k}">${k==='delivery'?'':rect(69,ys[i],212,34)}${txt(s,175,ys[i]+23,14,620)}</g>`).join('');
 b+=waterfall.edges.map(([from,to],i)=>`<g data-edge="${from}-${to}">${edge('M175 '+(ys[i]+34)+'V'+(ys[i+1]-1))}<g aria-label="交接" stroke="#886448" stroke-width="1" fill="#eddfca"><rect x="158" y="${ys[i]+39}" width="11" height="5"/><rect x="147" y="${ys[i]+39}" width="11" height="5"/><rect x="152" y="${ys[i]+34}" width="11" height="5"/></g></g>`).join('');
 b+=txt('箭頭只往下一階段；原圖未安排正常回程。',175,460,12);
 return wrap(350,479,'瀑布式設計的八個單向階段',b);
}
export function drawSpiral(){
 const starts=[16,191,366,541], span=143, startY=108, stride=78, rowH=46, bottomY=503;
 let b=rect(16,23,668,39,'#dbeee4',wire)+txt(spiral.top,350,48,16,700)+rect(16,bottomY,668,41,'#dbeee4',wire)+txt(spiral.bottom.join(' → '),350,bottomY+26,15,750);
 const labels=spiral.lanes.map((lane,i)=>{let laneX=starts[i],mid=laneX+span/2;
  let s=txt(lane.title,mid,86,15,680)+edge('M'+(laneX+span-9)+' 65V'+(startY-7),true);
  for(let j=0;j<lane.stages.length;j++){
   const item=lane.stages[j];if(!item)continue;
   const [id,main,sub,rows=1]=item, y=startY+j*stride, h=rowH+(rows-1)*stride;
   s+=`<g data-stage="${id}">${rect(laneX,y,span,h)}${txt(main,mid,y+(sub?20:h/2+5),13.5,690)}${sub?txt(sub,mid,y+37,11):''}</g>`;
  }
 return s;
 }).join('');
 for(let j=1;j<5;j++){const y=startY+j*stride-16;b+=`<path d="M16 ${y}H684" stroke="#a0b8a9" stroke-dasharray="6 5"/>`;}
 b+=labels;
 // Original p.36: three adjacent-lane exchanges in each of five rows.
 for(const j of spiral.exchangeBands)for(let i=0;i<starts.length-1;i++){
  const y=startY+j*stride+rowH/2;
  b+=edge('M'+(starts[i]+span+3)+' '+y+'H'+(starts[i+1]-3),true);
 }
 b+=txt('時間',718,114,12)+edge('M718 124V476')+txt('橫雙箭頭：組間交換資料　│　右側箭頭：時間往下',350,572,13);
 return wrap(750,592,'螺旋式 SoC 設計的四條並行工作線及雙向回饋',b);
}
