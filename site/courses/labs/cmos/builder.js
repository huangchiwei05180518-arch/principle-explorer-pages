(() => {
'use strict';
const names='ABCDEF'.split('');
const leaf=(g='A')=>({g});
const pair=(op,l,r)=>({op,l,r});
const presets={inv:()=>leaf(),nand:()=>pair('s',leaf(),leaf('B')),nor:()=>pair('p',leaf(),leaf('B')),aoi:()=>pair('p',pair('s',leaf(),leaf('B')),leaf('C')),oai:()=>pair('s',pair('p',leaf(),leaf('B')),leaf('C')),aoi22:()=>pair('p',pair('s',leaf(),leaf('B')),pair('s',leaf('C'),leaf('D'))),oai31:()=>pair('s',pair('p',leaf(),pair('p',leaf('B'),leaf('C'))),leaf('D')),a5oai31reverse:()=>pair('s',pair('p',leaf('B'),pair('p',leaf('C'),leaf('D'))),leaf()),a5oai31:()=>pair('s',leaf(),pair('p',leaf('B'),pair('p',leaf('C'),leaf('D')))),split:()=>pair('s',pair('s',leaf(),pair('p',leaf('B'),leaf('C'))),leaf('D')),conflict:()=>pair('s',leaf(),pair('p',pair('p',leaf('B'),pair('s',leaf('C'),leaf('D'))),leaf('E')))};
const inputs=t=>t.g?[t.g]:[...inputs(t.l),...inputs(t.r)];
const str=t=>t.g?t.g:'('+str(t.l)+(t.op==='s'?' ∧ ':' ∨ ')+str(t.r)+')';
function conducting(t,b){return t.g?!!b[t.g]:t.op==='s'?conducting(t.l,b)&&conducting(t.r,b):conducting(t.l,b)||conducting(t.r,b);}
function circuit(tree,type){
 let count=0,inner=0;const devices=[];
 const a5ReverseP=type==='p'&&JSON.stringify(tree)===JSON.stringify(presets.a5oai31());
 const physicalTree=a5ReverseP?pair('s',leaf(),pair('p',leaf('D'),pair('p',leaf('C'),leaf('B')))):tree;
 function visit(t,a,b){
   if(t.g){
      const dev={id:type.toUpperCase()+ ++count,g:t.g,a,b};
      devices.push(dev);return {...dev};
   }
   const op=type==='p'?(t.op==='s'?'p':'s'):t.op;
   if(op==='s'){const mid=(type==='p'?'P':'N')+'int'+(a5ReverseP?3- ++inner:++inner);return pair(op,visit(t.l,a,mid),visit(t.r,mid,b));}
   return pair(op,visit(t.l,a,b),visit(t.r,a,b));
 }
 const graph=visit(physicalTree,type==='p'?'VDD':'Y',type==='p'?'Y':'GND');
 if(a5ReverseP)devices.sort((a,b)=>a.g.localeCompare(b.g));
 return {graph,devices};
}
function replace(t,path,next){if(!path)return next;const h=path[0];return {...t,[h]:replace(t[h],path.slice(1),next)};}
const get=(t,p)=>[...p].reduce((v,k)=>v[k],t);
function compactOrder(p,n){
 const size=p.length,states=Array.from({length:1<<size},()=>new Map());
 states[0].set('',{cost:0,order:[]});
 for(let mask=0;mask<states.length-1;mask++){
   for(const v of states[mask].values())for(let i=0;i<size;i++)if(!(mask&(1<<i))){
     for(let flip=0;flip<4;flip++){
       const pd=p[i],nd=n[i],pl=flip&1?pd.b:pd.a,pr=flip&1?pd.a:pd.b,nl=flip&2?nd.b:nd.a,nr=flip&2?nd.a:nd.b;
       const cost=v.cost+(mask?Number(v.pr!==pl)+Number(v.nr!==nl):0);
       const next=states[mask|(1<<i)],key=pr+'|'+nr;
       if(!next.has(key)||next.get(key).cost>cost)next.set(key,{cost,pr,nr,order:[...v.order,{i,pl,pr,nl,nr}]});
     }
   }
 }
 return [...states.at(-1).values()].reduce((a,b)=>b.cost<a.cost?b:a);
}
function sourceA5Order(p,n,variant){
 const nets=variant==='near-output'
   ? {p:['VDD','Y','Pint1','Pint2','VDD'],n:['Y','Nint1','GND','Nint1','GND']}
   : {p:['Y','VDD','Pint1','Pint2','Y'],n:['GND','Nint1','Y','Nint1','Y']};
 const order=[...'ABCD'].map((g,j)=>{
   const i=p.findIndex(d=>d.g===g);
   const [pl,pr]=nets.p.slice(j,j+2),[nl,nr]=nets.n.slice(j,j+2);
   const eq=(d,a,b)=>d&&(d.a===a&&d.b===b||d.a===b&&d.b===a);
   if(p[i]?.g!==n[i]?.g||!eq(p[i],pl,pr)||!eq(n[i],nl,nr))throw new Error('A5 ordering would change connectivity');
   return {i,pl,pr,nl,nr};
 });
 return {order};
}
function layoutModel(p,n,compact=true,a5Variant=''){
 const left=112,step=100,rowP=62;
 const nets=[...new Set(['VDD','GND','Y',...p.flatMap(d=>[d.g,d.a,d.b]),...n.flatMap(d=>[d.g,d.a,d.b])])];
 if(a5Variant)nets.splice(0,nets.length,'VDD','GND','Y','A','B','C','D','Pint1','Pint2','Nint1');
 const tracks=Object.fromEntries(nets.map((v,i)=>[v,103+15*i]));
 const rowN=119+15*nets.length,w=left+step*(p.length-1)+56;
 const plan=a5Variant?sourceA5Order(p,n,a5Variant):compact?compactOrder(p,n):{cost:2*(p.length-1),order:p.map((d,i)=>({i,pl:d.a,pr:d.b,nl:n[i].a,nr:n[i].b}))};
 function place(ds,type,y){
   const placed=plan.order.map((d,j)=>({...ds[d.i],x:left+step*j,y,type,left:d[type+'l'],right:d[type+'r']}));
   const dx=type==='p'?-4:4,breaks=[],strips=[],regions=[],gates=[],ports=[];
   const tap={x:type==='p'?60:73,y,net:type==='p'?'VDD':'GND',kind:'tap'};
   let stripStart=placed[0].x-35,segStart=stripStart;
   function region(x1,x2,net){regions.push({x1,x2,net});ports.push({x:(x1+x2)/2+dx,y,net,kind:'active'});}
   for(let i=0;i<placed.length;i++){
     const d=placed[i], next=placed[i+1];
     gates.push({x1:d.x-6,x2:d.x+6,x:d.x,net:d.g,id:d.id});
     ports.push({x:d.x+dx/2,y,net:d.g,kind:'gate'});
     region(segStart,d.x-6,d.left);
     if(next&&compact&&d.right===next.left){segStart=d.x+6;continue;}
     const end=d.x+35;
     region(d.x+6,end,d.right);strips.push({x1:stripStart,x2:end});
     if(next){stripStart=segStart=next.x-35;breaks.push({x1:end,x2:stripStart,left:d.right,right:next.left});}
   }
   return {placed,gates,regions,strips,ports:[tap,...ports],breaks};
 }
 const pm=place(p,'p',rowP),nm=place(n,'n',rowN);
 return {p:pm.placed,n:nm.placed,pm,nm,tracks,w,rowP,rowN,order:plan.order.map(d=>p[d.i].g),cost:pm.breaks.length+nm.breaks.length};
}
if(typeof module!=='undefined')module.exports={presets,inputs,conducting,circuit,layoutModel,compactOrder};
if(typeof document==='undefined')return;
function mountBuilder(root){
const $=id=>root.querySelector('#'+id);
const rect=(x,y,w,h,f,other='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${other}/>`;
const ln=(x,y,x2,y2,c,w=2,other='')=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${other}/>`;
const tx=(x,y,s,cl='builder-label')=>`<text x="${x}" y="${y}" class="${cl}">${s}</text>`;
const {paint:color,dot:box,cutLine}=window.CmosProcess;
const svg=(w,h,label,s,fixed=false)=>`<svg viewBox="0 0 ${w} ${h}" ${fixed?`class="process-figure" width="${w}" height="${h}" style="--diagram-width:${w}px"`:''} role="img" aria-label="${label}">${s}</svg>`;
let tree=presets.inv(),picked='',undo=[],bits={},cut='p',compact=true,selectedNet='';
const a5Mode=()=>JSON.stringify(tree)===JSON.stringify(presets.a5oai31())?'near-output':JSON.stringify(tree)===JSON.stringify(presets.a5oai31reverse())?'near-ground':'';
function edit(next,path=''){undo.push([tree,picked]);tree=next;picked=path;render();}
function treeHTML(t,p=''){return t.g?`<button data-path="${p}" aria-pressed="${p===picked}">${t.g}</button>`:`<span class="group-node"><b>${t.op==='s'?'串聯':'並聯'}</b>${treeHTML(t.l,p+'l')}${treeHTML(t.r,p+'r')}</span>`;}
function schematic(p,n){
 const {gateOffset,transistor}=window.CmosSchematic;
 const ink='#35453f';
 const commonInput=p.graph.g===n.graph.g?p.graph.g:undefined;
 const wire=(x,y,u,v)=>ln(x,y,u,v,ink);
 const junction=(x,y)=>`<circle cx="${x}" cy="${y}" r="3" fill="${ink}"/>`;
 const label=(x,y,value)=>`<text x="${x}" y="${y}" text-anchor="middle">${value}</text>`;
 function size(t){
   if(t.g)return [144,66];
   const [a,b]=size(t.l),[c,d]=size(t.r);
   return t.op==='s'?[Math.max(a,c),b+d]:[a+c,Math.max(b,d)+36];
 }
 function draw(t,x,y,w,h,type){
  const cx=x+w/2;
  if(t.g){
   const cy=y+h/2,on=type==='p'?!bits[t.g]:!!bits[t.g],lead=cx-gateOffset(type);
   return wire(cx,y,cx,cy-16)+wire(cx,cy+16,cx,y+h)+
    wire(cx-(commonInput?76:59),cy,lead,cy)+(commonInput?'':tx(cx-65,cy-6,t.g))+
    transistor({type,id:t.id,x:cx,y:cy,on})+
    tx(cx+10,cy-2,t.id)+tx(cx+10,cy+12,on?'ON':'OFF','builder-small device-state');
  }
  const [a,b]=size(t.l),[c,d]=size(t.r);
  if(t.op==='s'){
   const h1=h*b/(b+d);
   return draw(t.l,x,y,w,h1,type)+draw(t.r,x,y+h1,w,h-h1,type);
  }
  const w1=w*a/(a+c),x1=x+w1/2,x2=x+w1+(w-w1)/2,top=y+14,bottom=y+h-14;
  return wire(x1,top,x2,top)+wire(cx,y,cx,top)+wire(x1,bottom,x2,bottom)+
   wire(cx,bottom,cx,y+h)+junction(cx,top)+junction(cx,bottom)+
   draw(t.l,x,top,w1,h-28,type)+draw(t.r,x+w1,top,w-w1,h-28,type);
 }
 const [pw,ph]=size(p.graph),[nw,nh]=size(n.graph);
 const width=Math.max(pw,nw)+72,cx=width/2,top=32,join=top+ph+14,bottom=join+14+nh;
 const upper=label(cx,24,'VDD')+wire(cx-16,top,cx+16,top)+draw(p.graph,(width-pw)/2,top,pw,ph,'p');
 const output=wire(cx,top+ph,cx,join+14)+wire(cx,join,cx+42,join)+junction(cx,join)+tx(cx+47,join+4,'Y');
 const input=commonInput?wire(cx-76,top+ph/2,cx-76,join+14+nh/2)+
  wire(cx-94,join,cx-76,join)+junction(cx-76,join)+tx(cx-105,join+4,commonInput):'';
 const lower=draw(n.graph,(width-nw)/2,join+14,nw,nh,'n')+
  wire(cx,bottom,cx,bottom+7)+wire(cx-15,bottom+7,cx+15,bottom+7)+
  wire(cx-10,bottom+12,cx+10,bottom+12)+wire(cx-5,bottom+17,cx+5,bottom+17)+label(cx,bottom+33,'GND');
 return `<div class="textbook-schematic" style="--circuit-width:${width}px">${svg(width,bottom+39,'同一個 CMOS 電路的上拉與下拉',upper+input+output+lower)}</div>`;
}
function saveSchematic(){
 const original=$('circuits').querySelector('svg');
 const copy=original.cloneNode(true);
 const style=document.createElementNS("http://www.w3.org/2000/svg","style");
 // Use the lab's base schematic styling at every viewport size.
 style.textContent=`text{fill:#35453f;font:600 13px system-ui,sans-serif}
 .builder-small{font-size:10px}
 .channel,.gate-plate,.gate-bubble{fill:none;stroke:#35453f;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
 .mos-device[data-type=p][data-state=on] .channel{stroke:#21665b;stroke-width:3.5}
 .mos-device[data-type=n][data-state=on] .channel{stroke:#9a4e2d;stroke-width:3.5}`;
 copy.prepend(style);
 const svg=new XMLSerializer().serializeToString(copy).replace(/[ \t]+$/gm,"")+"\n";
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
 a.download="cmos-circuit.svg";
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$('downloadCircuitSvg').addEventListener('click',saveSchematic);
$('downloadLayoutSvg').addEventListener('click',()=>{
 const copy=$('layoutOut').querySelector('svg').cloneNode(true);
 const style=document.createElementNS('http://www.w3.org/2000/svg','style');
 style.textContent='text{fill:#26394d;font:600 13px system-ui,sans-serif}.builder-small{font-size:11px}.process-cut{fill:none;stroke:#576b7c;stroke-width:1.4;stroke-dasharray:6 4}.cut-label{font-size:12px}';
 copy.prepend(style);
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)+'\n'],{type:'image/svg+xml'}));
 a.download='cmos-layout-'+(a5Mode()?a5Mode()+'-':'')+(compact?'shared':'separate')+'.svg';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
});

function highlight(net,base){return selectedNet===net?'#bd5209':base;}
function viewTop(m){
 let s=rect(4,m.rowP-28,m.w-8,50,color.well,`stroke="${color.wellEdge}" stroke-dasharray="5 3"`)+tx(8,m.rowP-34,'n-well · PMOS');
 for(const [k,y] of Object.entries(m.tracks))s+=ln(54,y,m.w-13,y,highlight(k,color.m2),selectedNet===k?6:3)+tx(7,y+4,k,'builder-small');
 for(const [t,row,y] of [['p',m.pm,m.rowP],['n',m.nm,m.rowN]]){
   const tap=row.ports[0];
   s+=rect(tap.x-7,y-8,14,16,color[t==='p'?'n':'p'])+tx(7,y+(t==='p'?4:23),t==='p'?'Well tap':'Substrate tap','builder-small');
   for(const a of row.strips)s+=rect(a.x1,y-10,a.x2-a.x1,20,color[t]);
   for(const a of row.regions)if(selectedNet===a.net)s+=rect(a.x1,y-10,a.x2-a.x1,20,'#f9c76d');
   for(const b of row.breaks){const x=(b.x1+b.x2)/2;s+=ln(x,y-12,x,y+12,'#98562f',1,'stroke-dasharray="3 2"')+tx(x-7,y+25,'Gap','builder-small');}
   for(const g of row.gates)s+=rect(g.x1,y-16,g.x2-g.x1,32,highlight(g.net,color.poly))+tx(g.x-10,y-20,g.id+'·'+g.net,'builder-small');
   for(const o of row.ports)s+=ln(o.x,y,o.x,m.tracks[o.net],highlight(o.net,color.metal),selectedNet===o.net?4:2)+box(o.x,y)+box(o.x,m.tracks[o.net]);
 }
 const y=cut==='p'?m.rowP:m.rowN;
 s+=cutLine(`M29 ${y}H${m.w-8}`)+tx(19,y-6,'X','cut-label')+tx(m.w-24,y-6,'X′','cut-label');
 return svg(m.w,m.rowN+38,'有切線的 CMOS 俯視版圖',s,true);
}
function viewCut(m){
 const isP=cut==='p',row=isP?m.pm:m.nm,fill=color[cut],tap=row.ports[0];
 const contactOffset=29;
 let s=rect(32,85,m.w-44,67,color.sub,`stroke="${color.subEdge}"`)+rect(32,47,m.w-44,38,color.ild)+tx(34,146,'p-substrate');
 if(isP)s+=rect(32,85,m.w-44,48,color.well,`stroke="${color.wellEdge}"`)+tx(34,125,'n-well');
 s+=tx(18,75,'X','cut-label')+tx(m.w-24,75,'X′','cut-label')+rect(tap.x-7,85,14,18,color[isP?'n':'p']);
 for(const a of row.regions)s+=rect(a.x1,85,a.x2-a.x1,18,selectedNet===a.net?'#f9c76d':fill);
 for(const g of row.gates)s+=rect(g.x1,82,g.x2-g.x1,3,color.oxide)+rect(g.x1,61,g.x2-g.x1,21,highlight(g.net,color.poly))+tx(g.x-9,121,g.id,'builder-small');
 const ports=[...row.ports].sort((a,b)=>a.x-b.x);
 let terminalIndex=0,labels='';
 for(const o of ports){
   const gate=o.kind==='gate',metal=highlight(o.net,color.metal);
   const labelY=gate?22:72-25*(terminalIndex++%2);
   s+=rect(o.x-2,51,4,gate?13:39,metal)+rect(o.x-6,49,12,5,metal);
   labels+=`<text class="builder-small process-net-label" x="${o.x}" y="${labelY}" text-anchor="middle">${o.net}</text>`;
   if(labelY<72)labels+=ln(o.x,labelY+3,o.x,47+contactOffset,'#8491a5',1,'stroke-dasharray="3 2"');
 }
 for(const b of row.breaks){const x=(b.x1+b.x2)/2;s+=ln(x,77,x,110,'#98562f',1,'stroke-dasharray="3 2"')+tx(x-9,69,'Gap','builder-small');}
 return svg(m.w,166+contactOffset,isP?'穿過 PMOS 列的製程剖面':'穿過 NMOS 列的製程剖面',`<g transform="translate(0 ${contactOffset})">${s}</g>`+labels,true);
}
function result({followNet=false}={}){
 const p=circuit(tree,'p'),n=circuit(tree,'n'),m=layoutModel(p.devices,n.devices,compact,a5Mode());
 const select=$('netTrace');
 if(!Object.hasOwn(m.tracks,selectedNet))selectedNet='';
 const row=()=>cut==='p'?m.pm:m.nm;
 const port=()=>row().ports.find(item=>item.net===selectedNet);
 if(followNet&&selectedNet&&!port()){
  const other=cut==='p'?m.nm:m.pm;
  if(other.ports.some(item=>item.net===selectedNet))cut=cut==='p'?'n':'p';
 }
 $('circuits').innerHTML=schematic(p,n);
 $('layoutOut').innerHTML=viewTop(m);$('cutOut').innerHTML=viewCut(m);
 $('process-workspace').style.setProperty('--process-ratio',m.w/(m.rowN+38));
 $('processStatus').textContent=selectedNet
  ? (port()?`已標示 ${selectedNet} · ${cut==='p'?'PMOS':'NMOS'} 列`:`${selectedNet} 在另一條切線上`)
  : '點選節點，在兩張圖上一起追蹤。';
 if(followNet&&port())for(const el of scrollers){
  if(!el.clientWidth)continue;
  const drawing=el.querySelector('svg');
  const bounds=drawing.getBoundingClientRect();
  const width=Math.min(bounds.width,bounds.height*m.w/drawing.viewBox.baseVal.height);
  el.scrollLeft=(bounds.width-width)/2+port().x*width/m.w-el.clientWidth/2;
 }
 select.innerHTML='<option value="">不追蹤</option>'+Object.keys(m.tracks).map(k=>`<option>${k}</option>`).join('');
 select.value=selectedNet;
 $('layoutStats').textContent='共同閘極順序：'+m.order.join('、')+'。擴散斷口：PMOS '+m.pm.breaks.length+' 個、NMOS '+m.nm.breaks.length+' 個。'+(compact?'這是共同順序下的最少總斷口，不等於最小晶片面積。':'目前不合併擴散區。')+(a5Mode()?' A5 教材對照：固定 A、B、C、D 的順序；Y 對應教材的 Z。':'');
 $('staticY').textContent='Y＝'+Number(!conducting(tree,bits));
 root.querySelectorAll('[data-cut]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cut===cut)));
 $('compactCut').value=cut;
}
function render(){
 const letters=[...new Set(inputs(tree))].sort(), at=get(tree,picked);
 $('tree').innerHTML=treeHTML(tree);
 $('rule').textContent='Y＝NOT '+str(tree)+'。選取閘極：'+at.g+'。';
 $('undoEdit').disabled=undo.length===0;$('removeDevice').disabled=!picked;
 $('addSeries').disabled=$('addParallel').disabled=inputs(tree).length>=8;
 $('inputName').value=at.g;
 $('bits').innerHTML=letters.map(g=>`<button data-toggle="${g}" aria-pressed="${!!bits[g]}">${g}＝${Number(!!bits[g])}</button>`).join('');
 result();
 root.dispatchEvent(new Event('circuit-change'));
}
$('inputName').innerHTML=names.map(n=>`<option>${n}</option>`).join('');
$('inputName').addEventListener('change',e=>edit(replace(tree,picked,leaf(e.target.value)),picked));
$('tree').addEventListener('click',e=>{const b=e.target.closest('[data-path]');if(!b)return;picked=b.dataset.path;render();[...$('tree').querySelectorAll('button')].find(x=>x.dataset.path===picked)?.focus();});
root.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{const t=presets[b.dataset.preset]();let q=t,path='';while(!q.g){q=q.l;path+='l';}edit(t,path);}));
function add(op){
 const used=inputs(tree),g=names.find(n=>!used.includes(n))||'A';
 edit(replace(tree,picked,pair(op,get(tree,picked),leaf(g))),picked+'r');
}
$('addSeries').addEventListener('click',()=>add('s'));
$('addParallel').addEventListener('click',()=>add('p'));
$('removeDevice').addEventListener('click',()=>{
 if(!picked)return;
 const old=picked,parent=old.slice(0,-1),t=get(tree,parent),sibling=t[old.endsWith('l')?'r':'l'];
 let next=parent,sub=sibling;
 while(!sub.g){next+='l';sub=sub.l;}
 edit(replace(tree,parent,sibling),next);
});
$('undoEdit').addEventListener('click',()=>{[tree,picked]=undo.pop();render();});
$('bits').addEventListener('click',e=>{const g=e.target.closest('[data-toggle]')?.dataset.toggle;if(!g)return;bits[g]=!bits[g];render();$('bits').querySelector(`[data-toggle="${g}"]`).focus();});
root.querySelectorAll('[data-cut]').forEach(b=>b.addEventListener('click',()=>{cut=b.dataset.cut;result();}));
$('compactCut').addEventListener('change',e=>{cut=e.target.value;result();});
$('compact').addEventListener('change',e=>{compact=e.target.checked;result();});
$('netTrace').addEventListener('change',e=>{selectedNet=e.target.value;result({followNet:true});});
const scrollers=[...root.querySelectorAll('.scroll-diagram')];
scrollers.forEach((el,i)=>el.addEventListener('scroll',()=>{const other=scrollers[1-i];if(el.clientWidth&&other.clientWidth&&other.scrollLeft!==el.scrollLeft)other.scrollLeft=el.scrollLeft;}));
const params=new URLSearchParams(location.search);
const initial=params.get('preset')??(params.get('circuit')==='nand'?'nand':null);
if(initial&&Object.hasOwn(presets,initial))tree=presets[initial]();
if(initial==='a5oai31'||initial==='a5oai31reverse'){compact=params.get('diffusion')!=='separate';cut='n';selectedNet='Y';$('compact').checked=compact;}
const initialBits=params.get('bits');
const activeNames=[...new Set(inputs(tree))].sort();
if(initialBits&&/^[01]+$/.test(initialBits)&&initialBits.length===activeNames.length){
 activeNames.forEach((name,index)=>bits[name]=initialBits[index]==='1');
}
if(!tree.g){let leafNode=tree;while(!leafNode.g){leafNode=leafNode.l;picked+='l';}}
render();
return {
 read(){
  const names=[...new Set(inputs(tree))].sort();
  const pullUp=circuit(tree,'p'),pullDown=circuit(tree,'n');
  return {
   key:JSON.stringify([tree,names.map(name=>!!bits[name])]),
   names,bits:{...bits},p:pullUp.devices,n:pullDown.devices,
   pGraph:pullUp.graph,nGraph:pullDown.graph,
   output:(drive,value)=>Number(!conducting(tree,{...bits,[drive]:value}))
  };
 }
};
}
window.CmosBuilder={mount:mountBuilder};
})();
