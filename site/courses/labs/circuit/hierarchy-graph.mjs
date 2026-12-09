const short={left:'CSA 1',right:'CSA 2',third:'CSA 3',fourth:'CSA 4',final:'CPA'};
const letter=/^([a-z]+)(\d+)$/;
const pins=n=>n.module?Object.entries(n.bind):n.pins.map((source,i)=>[String(i),source]);
function layout(path,mobile,nodes){
 const root=path==='tree',gate=nodes.every(n=>!n.module),W=mobile?338:root?640:gate?560:660;
 let H,points;
 if(root){
  H=mobile?406:370;
  points={left:[W*.27,79],right:[W*.73,79],third:[W*.65,H*.466],fourth:[W*.43,H*.696],final:[W*.43,H*.888]};
 }else if(gate){
  H=220;
  points={p:[W*.31,60],g:[W*.31,149],h:[W*.59,106],s:[W*.65,37],k:[W*.81,157]};
 }else{
  const columns=mobile?3:Math.min(7,nodes.length), rows=Math.ceil(nodes.length/columns);
  H=140*rows+12;points=Object.fromEntries(nodes.map((n,i)=>[n.id,[(i%columns+.5)*W/columns,72+Math.floor(i/columns)*140]]));
 }
 return {root,gate,W,H,points};
}
function named(ref){return ref.split('.')[0];}
const bank=(ref)=>ref.match(letter)?.[1]??ref;
const index=ref=>Number(ref.match(letter)?.[2]??0);
export function graphData(def,path,view,mobile=false){
 const nodes=def.nodes.filter(n=>n.op!=='ZERO'), spec=layout(path,mobile,nodes);
 const refs=new Map(nodes.map(n=>[n.id,n]));
 const edges=new Map();
 for(const n of nodes)for(const [pin,ref] of pins(n)){
  if(ref==='zero')continue;
  const from=ref.includes('.')?named(ref):refs.has(ref)?ref:spec.gate?ref:bank(ref).toUpperCase();
  const sourcePort=ref.includes('.')?bank(ref.split('.')[1]):spec.gate?ref:from;
  const destPort=n.module?bank(pin):pin;
  const key=from+'.'+sourcePort+'>'+n.id+'.'+destPort;
  if(!edges.has(key))edges.set(key,{key,from,sourcePort,to:n.id,destPort,targets:[]});
  edges.get(key).targets.push({pin,ref});
 }
 return {...spec,nodes,edges:[...edges.values()],view};
}
const traces={s:'#196654',k:'#6c4a82',logic:'#34594f',selected:'#934300'};
const gateShape={
 AND:'M -19 -14 H -5 A 14 14 0 0 1 -5 14 H -19 Z',
 OR:'M -19 -14 Q 5 -15 17 0 Q 5 15 -19 14 Q -8 0 -19 -14 Z',
 XOR:'M -17 -14 Q 7 -15 19 0 Q 7 15 -17 14 Q -6 0 -17 -14 Z',
 NOT:'M -16 -14 L 12 0 L -16 14 Z',
 BUF:'M -16 -14 L 16 0 L -16 14 Z',
};
export function drawGraph(doc,def,path,view,{title,selected,pin,choose,mobile=false}){
 const data=graphData(def,path,view,mobile),{root,gate,W,H,points,nodes,edges}=data;
 const svg=(tag,attrs={},text='')=>{
  const n=doc.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
  if(text)n.textContent=text;
  return n;
 };
 const picture=svg('svg',{viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':'本層實際連線圖',class:'hier-graph','data-view':root?'tree':gate?'gates':'module'});
 const wires=svg('g',{class:'hier-wires'});
 const labels=svg('g',{class:'hier-net-labels'});
 const shapes=svg('g',{class:'hier-shapes'});
 const terminals=svg('g',{class:'hier-terminals'});
 const focusLayer=svg('g',{class:'hier-focus-wires'});
 picture.append(wires,shapes,focusLayer,terminals,labels);
 const t=(host,x,y,text,anchor='middle',kind='pin')=>host.append(svg('text',{x,y,'text-anchor':anchor,class:'hier-g-'+kind},text));
 const terminal=(host,x,y,fill='#fff')=>host.append(svg('circle',{cx:x,cy:y,r:2.15,fill,stroke:'#36594f','stroke-width':1.2}));
 const gatePin=(host,x,y)=>host.append(svg('rect',{x:x-1.6,y:y-1.6,width:3.2,height:3.2,fill:'#f9fcfa',stroke:'#36594f','stroke-width':1}));
 const stroke=(host,d,color,attrs={})=>{const o=svg('path',{d,fill:'none',stroke:color,class:'hier-orthogonal',...attrs});host.append(o);return o;};
 const gap=root?(mobile?27:39):26,boxW=root?(mobile?88:112):52;
 const busEnds={};
 const junctions=new Map();
 function moduleTerminal(x,y){terminal(terminals,x,y);}
 function appendWire(e,d,active=false,titleText=null){
  const color=active?traces.selected:traces[e.sourcePort]??traces.logic;
  const wire=stroke(active?focusLayer:wires,d,color,{'stroke-width':active?2.7:e.targets.length>1?1.9:1.45,'data-wire':e.from+'>'+e.to,
   'data-wire-key':e.key,'data-active':active,'data-current-ref':active?e.targets.find(z=>z.pin===pin).ref:''});
  wire.append(svg('title',{},titleText??e.targets.map(z=>z.ref+' → '+e.to+'.'+z.pin).join(', ')));
 }
 if(root){
  for(const n of nodes){
   const [x,y]=points[n.id],keys=n.id==='final'?['a','b']:['a','b','c'];
   keys.forEach((key,i)=>{busEnds[n.id+'.'+key]=[x+(i-(keys.length-1)/2)*gap,y-20];});
   if(n.id!=='final'){
    busEnds[n.id+'.s']=[x-gap/2,y+20];
    busEnds[n.id+'.k']=[x+gap/2,y+20];
   }
  }
  const nets={};
  for(const e of edges){
   const to=busEnds[e.to+'.'+e.destPort];
   if(!to)continue;
   const part=e.targets.find(z=>z.pin===pin),active=selected===e.to&&!!part;
   let from=busEnds[e.from+'.'+e.sourcePort],route;
   if(!from){
    const i='ABCDEF'.indexOf(e.from), home=points[i<3?'left':'right'][0];
    from=nets[e.from]??=[home+((i%3)-1)*gap,22];
    const tab=active?(index(part.ref)-1.5)*2.5:0;
    route=`M ${from[0]+tab} ${from[1]} V ${to[1]-11} H ${to[0]} V ${to[1]}`;
   }else{
    const bypass=e.from==='left'&&e.to==='fourth';
    const track=bypass?12:null;
    const shift=(e.destPort==='a'?-.13:e.destPort==='b'?0:.13)*(to[1]-from[1]);
    const ty=(to[1]+from[1])/2+shift;
    route=bypass?`M ${from[0]} ${from[1]} V ${from[1]+13} H ${track} V ${to[1]-11} H ${to[0]} V ${to[1]}`:
     `M ${from[0]} ${from[1]} V ${ty} H ${to[0]} V ${to[1]}`;
   }
   appendWire(e,route,active);
  }
  for(const [id,[x,y]] of Object.entries(nets)){terminal(shapes,x,y);t(labels,x,y-7,id);}
  for(const [key,[x,y]] of Object.entries(busEnds)){
   moduleTerminal(x,y);const [name,port]=key.split('.');
   const node=nodes.find(n=>n.id===name);
   const width=Number(node.module.at(-1));
   if(port==='s'||port==='k')t(labels,x+(port==='s'?-3:3),y+13,port.toUpperCase()+'['+(width-1)+':0]',port==='s'?'end':'start');
   else t(labels,x,y+11,port.toUpperCase());
  }
  const [fx,fy]=points.final;
  stroke(wires,`M ${fx} ${fy+20} V ${H-10} H ${fx+56}`,traces.logic,{'stroke-width':1.8});
  terminal(shapes,fx+56,H-10);t(labels,fx+63,H-7,'T[7:0]','start');
 }else if(gate){
  const end=(id,p)=>{
   const [x,y]=points[id];
   return [x-24,y+(p==='0'?-7:7)];
  };
  const inputsY={a:30,b:83,c:190};
  const driven=new Map();
  function branched(x,y,key){if(!junctions.has(key))junctions.set(key,[x,y]);}
  for(const [i,e] of edges.entries()){
   const [tx,ty]=end(e.to,e.destPort),source=points[e.from];
   const [sx,sy]=source?[source[0]+24,source[1]]:[25,inputsY[e.from]??108];
   const spine=source?(tx>sx+12?sx+8:Math.min(tx-7,Math.max(23,sx+8))):43+['a','b','c'].indexOf(e.from)*12;
   const route=source&&tx<=sx+12?`M ${sx} ${sy} H ${sx+5} V ${203-i%3*5} H ${tx-5} V ${ty} H ${tx}`:
    `M ${sx} ${sy} H ${spine} V ${ty} H ${tx}`;
   const depend=sx+':'+sy+':'+spine,prior=driven.get(depend);
   if(prior!==undefined&&prior!==ty)branched(spine,Math.abs(prior-sy)<Math.abs(ty-sy)?prior:ty,depend);
   driven.set(depend,ty);
   appendWire(e,route,selected===e.to&&e.targets.some(z=>z.pin===pin));
  }
  for(const [k,y] of Object.entries(inputsY)){terminal(shapes,25,y);t(labels,17,y+3,k.toUpperCase(),'end');}
  for(const [k,ref] of Object.entries(def.outputs)){
   const pos=points[ref];if(!pos)continue;
   const [x,y]=pos,ry=k==='s'?39:182;
   stroke(wires,`M ${x+24} ${y} H ${W-30} V ${ry}`,traces[k]??traces.logic,{'stroke-width':1.6});
   terminal(shapes,W-30,ry);
   t(labels,W-22,ry+4,k.toUpperCase(),'start');
  }
  for(const [x,y] of junctions.values())shapes.append(svg('circle',{cx:x,cy:y,r:2.4,fill:'#34594f'}));
 }else{
  // Each FA has named input/output pins. ISO-style same-name net labels link nets
  // across columns; this avoids drawing a dense bundle over every adjacent FA.
  for(const n of nodes){
   const [x,y]=points[n.id],bind=pins(n);
   bind.forEach(([port,ref],i)=>{
    const tx=x+(i-1)*16,m=y-37-(i%2)*11;
    const active=selected===n.id&&pin===port;
    const e=edges.find(z=>z.to===n.id&&z.destPort===port);
    if(e)appendWire(e,`M ${tx} ${m} V ${y-20}`,active);
    else stroke(wires,`M ${tx} ${m} V ${y-20}`,traces.logic,{'stroke-width':1.4});
    moduleTerminal(tx,y-20);t(labels,tx,m-4,ref==='zero'?'0':ref.replace('.','·'));
   });
   for(const [i,k] of ['s','k'].entries()){
    const tx=x+(i*2-1)*12;
    const port=Object.entries(def.outputs).find(([,r])=>r===n.id+'.'+k)?.[0]??null;
    if(!port)continue;
    stroke(wires,`M ${tx} ${y+20} V ${y+34}`,traces[k],{'stroke-width':1.5});
    moduleTerminal(tx,y+20);
    t(labels,tx,y+47,port.toUpperCase());
   }
  }
 }
 for(const n of nodes){
  const [x,y]=points[n.id],active=n.id===selected;
  const g=svg('g',{role:'button',tabindex:0,'aria-pressed':active,'aria-label':'查看 '+title(n.id),'data-select':n.id,transform:`translate(${x} ${y})`});
  g.onclick=()=>choose(n.id);
  g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(n.id);}};
  const ink=active?traces.selected:'#34594f',style={fill:'#f8fcfa',stroke:ink,'stroke-width':active?2.4:1.65};
  if(gate){
   const d=gateShape[n.op];
   g.append(d?svg('path',{d,...style,class:'hier-gate','data-symbol':n.op}):svg('rect',{x:-18,y:-14,width:34,height:28,...style,'data-symbol':n.op}));
   if(n.op==='XOR')stroke(g,'M -22 -14 Q -12 0 -22 14',ink,{'stroke-width':1.65});
   if(n.op==='NOT')g.append(svg('circle',{cx:16,cy:0,r:3.8,...style}));
   for(const p of n.pins.keys()){
    const iy=p===0?(n.pins.length===1?0:-7):7, inX=n.op==='AND'?-19:['NOT','BUF'].includes(n.op)?-16:n.op==='XOR'?-18:-14;
    stroke(g,`M -24 ${iy} H ${inX}`,ink);gatePin(g,-24,iy);
   }
   const tip=({AND:9,OR:17,XOR:19,NOT:20,BUF:16})[n.op]??16;
   stroke(g,`M ${tip} 0 H 24`,ink);gatePin(g,24,0);
   t(g,0,-22,n.id.toUpperCase()+' · '+n.op,'middle','name');
  }else{
   g.append(svg('rect',{x:-boxW/2,y:-20,width:boxW,height:40,rx:1.5,...style,class:'hier-module-outline'}));
   t(g,0,root&&n.id!=='final'?4:1,root?short[n.id]:'FA '+n.id.slice(3),'middle','name');
   if(root&&n.id!=='final'){t(g,-gap/2,16,'S');t(g,gap/2,16,'K');}
  }
  shapes.append(g);
 }
 return picture;
}
