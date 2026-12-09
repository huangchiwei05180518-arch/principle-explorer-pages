const label={ADD:'+',MUL:'×',SUB:'−',LT:'<'};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const z=(s,x,y,extra='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" '+extra+'>'+esc(s)+'</text>';
const lectureLanes={v1:64,v2:170,v3:117,v4:117,v5:210,v6:304,v7:304,v8:445,v9:445,v10:568,v11:568};
const lectureDeps={v1:[],v2:[],v3:['v1','v2'],v4:['v3'],v5:['v4','v7'],v6:[],v7:['v6'],v8:[],v9:['v8'],v10:[],v11:['v10']};
const isLecture=rows=>rows.length===11&&rows.every(o=>Object.hasOwn(lectureDeps,o.id)&&o.deps.length===lectureDeps[o.id].length&&o.deps.every(x=>lectureDeps[o.id].includes(x)));
const tip=(from,to)=>{
 const dx=to.x-from.x,dy=to.y-from.y;
 const factor=1/(Math.hypot(dx/from.rx,dy/from.ry)||1);
 return {x:from.x+dx*factor,y:from.y+dy*factor};
};
const clear=(a,b,others)=>others.every(o=>{
 const dx=b.x-a.x,dy=b.y-a.y;
 const t=Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(a.x+t*dx-o.x,a.y+t*dy-o.y)>o.rx+4;
});
export function windowGraph(normalized,data,when,selected,{interactive=true,title=null,priorities=null,cycle=null,compareWidth=0,readable=false,windowLabels=null,binding=null}={}){
 if(!['early','late'].includes(when))throw Error('Unknown analysis');
 const name=title??(when==='early'?'最早開始 ASAP':'最晚開始 ALAP');
 const {windows,horizon}=data,lecture=isLecture(windows);
 const kinds=new Map(normalized.map(o=>[o.id,o.operator]));
 const counts=new Map(), used=new Map(), nodes=new Map();
 for(const o of windows) counts.set(o[when],(counts.get(o[when])??0)+1);
 const max=Math.max(1,...counts.values());
 const pitch=Math.max(96,Math.min(205,Math.max(0,...windows.map(o=>o.id.length))*7+48));
 const width=lecture?650:Math.max(350,compareWidth,max*pitch+48), height=172+horizon*69;
 const scale=beat=>110+(beat-1)*69;
 for(const o of windows){
  const j=used.get(o[when])??0,n=counts.get(o[when]);
  used.set(o[when],j+1);
  nodes.set(o.id,{x:lecture?lectureLanes[o.id]:n===1?width/2:54+(width-104-pitch/2)*j/(n-1),y:scale(o[when]),rx:21,ry:21,o});
 }
 const start={x:width/2,y:57,rx:35,ry:18},end={x:width/2,y:height-30,rx:35,ry:18};
 const parents=new Set(windows.flatMap(o=>o.deps));
 const bindingTags=binding?binding.groups.map(g=>{
  const places=g.members.map(id=>nodes.get(id));
  // Route the horizontal portion of A1 between beat lanes so it never encloses v7.
  // Association strokes have round ends and no arrowheads; dependencies render above them.
  const route=g.id==='A1'?[places[0],{x:places[0].x,y:225},{x:181,y:225},places[1],places[2]]:places;
  const bridge=route.length>1?'<path data-binding-association="'+g.id+'" d="'+route.map(({x,y},i)=>(i?'L':'M')+x+' '+y).join('')+'" fill="none" stroke="'+g.ink+'" stroke-opacity=".24" stroke-width="14" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>':'';
  const dots=places.map(({x,y})=>'<circle cx="'+x+'" cy="'+y+'" r="26" fill="#fffdf7" stroke="'+g.ink+'" stroke-width="2.3" pointer-events="none"/>').join('');
  return '<g data-resource="'+esc(g.id)+'" data-members="'+esc(g.members.join(' '))+'" data-beats="'+esc(g.beats.join(' '))+'" data-operators="'+esc(g.operators.join(' '))+'"><title>'+esc(g.id+'：'+g.members.join('、'))+'</title>'+bridge+dots+'</g>';
 }).join(''):'';
 const band=Array.from({length:horizon},(_,i)=>{const y=scale(i+1);return '<path d="M27 '+(y+32)+'H'+(width-18)+'" stroke="#777fc3" stroke-width="1.7"/>'+z(i+1,15,y+5,'font-size="'+(readable?18:14)+'" fill="#4955a2" font-weight="650"');}).join('');
 const pairs=[...nodes.values()].flatMap(b=>b.o.deps.length?b.o.deps.map(dep=>[nodes.get(dep),b]):[[start,b]]);
 for(const a of nodes.values())if(!parents.has(a.o.id))pairs.push([a,end]);
 const links=pairs.map(([a,b])=>{
  const highlight=a.o?.id===selected||b.o?.id===selected,ink=highlight?'#9d4a21':'#283c3c';
  const obstacles=[...nodes.values()].filter(o=>o!==a&&o!==b);
  let bends=[];
  if(!clear(a,b,obstacles)){
   for(let dx=24;dx<width&&!bends.length;dx+=20)for(const sign of [-1,1]){
    const x=(a.x+b.x)/2+dx*sign,y=(a.y+b.y)/2;
    if(x<31||x>width-19)continue;
    const mid={x,y};
    if(clear(a,mid,obstacles)&&clear(mid,b,obstacles)){bends=[mid];break;}
   }
  }
  const from=tip(a,bends[0]??b), to=tip(b,bends.at(-1)??a);
  const prev=bends.at(-1)??from, theta=Math.atan2(to.y-prev.y,to.x-prev.x);
  const ux=Math.cos(theta),uy=Math.sin(theta), bx=to.x-8*ux,by=to.y-8*uy;
  return '<g data-from="'+esc(a.o?.id??'')+'" data-to="'+esc(b.o?.id??'')+'"><path d="'+[from,...bends,{x:bx,y:by}].map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+' '+p.y.toFixed(2)).join('')+'" stroke="'+ink+'" stroke-width="'+(highlight?2.3:1.55)+'" fill="none"/><path d="M'+(bx-4*uy)+' '+(by+4*ux)+'L'+(bx+4*uy)+' '+(by-4*ux)+'L'+to.x+' '+to.y+'Z" fill="'+ink+'"/></g>';
 }).join('');
 const idLabel=(s,x,y)=>'<text x="'+x+'" y="'+y+'" font-size="'+(readable?18:13)+'" fill="#33484d">'+esc(s)+'</text>';
 const items=[...nodes.values()].map(({x,y,rx,o})=>{
  const is=o.id===selected,picked=cycle?.chosen.includes(o.id),waiting=cycle?.waiting.includes(o.id);
  const group=binding?.membership.get(o.id);
  const action=interactive?' data-window-op="'+esc(o.id)+'" tabindex="0" role="button" aria-label="查看 '+esc(o.id)+(group?' · '+group.id+' · 第 '+o.early+' 拍':'')+' 的排程" aria-pressed="'+is+'"':'';
  const fill=kinds.get(o.id)==='MUL'?'#77d8b7':'#dedbfa';
  const hasWindow=windowLabels?.has(o.id), windowText=o.early===o.late?String(o.early):o.early+'–'+o.late;
  const windowMarks=hasWindow?'<title>'+esc(o.id+' 可開始：第 '+windowText+' 拍')+'</title>':'';
  const windowLabel=hasWindow?'<text x="'+(x+27)+'" y="'+(y+26)+'" font-size="16" font-weight="700" fill="#853a1d" data-force-window="'+esc(o.id)+'">'+esc(windowText+' 拍')+'</text>':'';
  const windowDash=hasWindow&&!is;
  const resourceLabel=group?'<text x="'+(x+26)+'" y="'+(y+18)+'" font-size="14" font-weight="800" fill="'+group.ink+'" stroke="#fffdf7" stroke-width="3" paint-order="stroke">'+group.id+'</text>':'';

  return '<g'+action+'>'+windowMarks+'<circle cx="'+x+'" cy="'+y+'" r="'+rx+'" fill="'+fill+'" stroke="'+(is||hasWindow?'#9d4a21':'#283c3c')+'" stroke-width="'+(is||picked||hasWindow?3:2)+'"'+(waiting||windowDash?' stroke-dasharray="4 3"':'')+'/>'+z(label[kinds.get(o.id)]??'?',x,y+7,'font-size="23" font-weight="650" pointer-events="none"')+idLabel(o.id+(priorities?' · '+priorities[o.id]:''),x+27,y+(group?-3:hasWindow?2:9))+resourceLabel+windowLabel+'</g>';
 }).join('');
 const nop=(p,desc)=>'<g><title>'+desc+'</title><ellipse cx="'+p.x+'" cy="'+p.y+'" rx="'+p.rx+'" ry="'+p.ry+'" fill="#e5e7e6" stroke="#283c3c" stroke-width="2"/>'+z('NOP',p.x,p.y+5,'font-size="14" font-weight="650"')+'</g>';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" role="'+(interactive?'group':'img')+'" aria-label="'+esc(name)+'" font-family="system-ui,sans-serif" fill="#203940"><rect width="100%" height="100%" fill="#fffdf7"/>'+z(name,width/2,22,'font-weight="700"')+band+bindingTags+links+items+nop(start,'虛擬起點，不占排程拍次')+nop(end,'虛擬終點，不占排程拍次')+'</svg>';
}
