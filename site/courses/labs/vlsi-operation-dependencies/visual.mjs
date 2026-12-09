import {ops,deps,sequenceEdges} from './graph-model.mjs';
const A={
  1:[77,111],2:[193,111],3:[129,204],4:[129,298],5:[225,396],
  6:[325,111],7:[325,298],8:[478,111],9:[478,278],
  10:[629,111],11:[629,278]
},D={...A,0:[363,46],n:[363,468]};
const ink='#213f46', edge='#3a7069', faint='#687789', warm='#865322';
const w=102, h=58;
const tag=x=>String(x).replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));
const t=(x,y,s,z=13,color=ink)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+z+'" text-anchor="middle">'+tag(s)+'</text>';
const tile=(x,y,ww,hh,fill,stroke)=>'<rect x="'+(x-ww/2)+'" y="'+(y-hh/2)+'" width="'+ww+'" height="'+hh+'" rx="9" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.4"/>';
function arrow(coords,color,dummy,id){
 const [x1,y1,x2,y2]=coords;
 return '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" fill="none" stroke="'+color+'" stroke-width="2" '+(dummy?'stroke-dasharray="5 5" ':'')+'marker-end="url(#'+id+')"/>';
}
export function render(mode){
 if(!['data','sequence'].includes(mode))throw Error('未知視圖');
 const seq=mode==='sequence', x=seq?D:A, bh=seq?36:h;
 const lead=seq?'排序相依圖':'資料流圖';
 let s='<rect x="1" y="1" width="720" height="500" rx="14" fill="#f7fbfa" stroke="#c9dad7"/>'+t(362,21,lead,16);
 s+='<defs><marker id="real" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0l8 4L0 8Z" fill="'+edge+'"/></marker><marker id="dummy" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0l8 4L0 8Z" fill="'+faint+'"/></marker></defs>';
 const port=(id,out)=>{const [px,py]=x[id];return [px,py+(out?1:-1)*(id==='0'||id==='n'?15:bh/2)]};
 if(seq)for(const [a,b] of sequenceEdges) {
  const aa=port(a,true),bb=port(b,false);
  if(a==='0')aa[0]+=(bb[0]-363)*.107;else bb[0]+=(aa[0]-363)*.107;
  s+=arrow([...aa,...bb],faint,true,'dummy');
 }
 for(const [a,b] of deps){
  const aa=port(a,true),bb=port(b,false);
  if([3,5].includes(b))bb[0]+=(aa[0]<bb[0]?-15:15);
  s+=arrow([...aa,...bb],edge,false,'real');
 }
 for(const {id,op,in:ins,out} of ops){
  const [px,py]=x[id];s+=tile(px,py,seq?82:w,bh,'#e8f4ee','#75a398');
  if(seq)s+=t(px,py+5,'#'+id+'  '+op,16);
  else {
   const show=v=>typeof v==='number'?'#'+v:v;
   s+=t(px,py-11,'#'+id+'  '+op,15)+t(px,py+7,ins.map(show).join('、'),12);
   if(out)s+=t(px,py+22,'輸出 '+out,11,warm);
  }
 }
 if(seq){for(const id of ['0','n']){const [px,py]=x[id];s+=tile(px,py,88,30,'#eef1f5',faint)+t(px,py+4,'NOP '+id,13)}}
 else s+=t(362,482,'# 是運算編號。沒有 # 的 3 是數字常數。實線由產生結果的運算指向使用它的運算。',12);
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 722 502" width="722" height="502" font-family="system-ui,sans-serif" role="img"><title>'+lead+'</title>'+s+'</svg>';
}
