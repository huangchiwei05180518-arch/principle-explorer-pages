import {validate,kinds} from './project.mjs?v=u7-4bit-1';
import {escape as x} from '../../../vlsi-test/circuit-editor/schematic.mjs';
export function diagramLayout(p){
 const {sorted}=validate(p);
 const depth=new Map(),groups=[],points=new Map();
 for(const n of sorted){
  const level=n.type==='INPUT'?0:Math.max(-1,...n.pins.filter(Boolean).map(k=>depth.get(k)))+1;
  depth.set(n.id,level); (groups[level]??=[]).push(n);
 }
 const rows=Math.max(0,...groups.filter(Boolean).map(g=>g.length));
 groups.forEach((group,c)=>group.forEach((n,r)=>points.set(n.id,n.xy??[25+c*166,32+(r+(rows-group.length)/2)*76])));
 const W=Math.max(460,...[...points.values()].map(v=>v[0]+140)), H=Math.max(310,...[...points.values()].map(v=>v[1]+66));
 return {sorted,points,W,H};
}
export function diagram(p,{interactive=false,selected=null,source=null,probe=false,selectedNet=null,netInspect=false,move=null,view=null}={}){
 const {sorted,points,W:baseW,H:baseH}=diagramLayout(p);
 const [W,H]=view??[baseW,baseH];
 if(move)points.set(move.id,move.xy);
 const palette=['#196779','#704b91','#855424','#137155','#a33e60'];
 const color=id=>palette[sorted.findIndex(k=>k.id===id)%palette.length];
 const pinY=(n,b,j)=>b+(n.pins.length===1?21:n.pins.length===2?14+14*j:8+14*j);
 const text=(xpos,y,str,attrs='')=>'<text x="'+xpos+'" y="'+y+'" '+attrs+'>'+x(str)+'</text>';
 const line=(p,stroke='#285650',width=2)=>'<path d="'+p+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'"/>';
 const shape=(d,fill='white')=>'<path d="'+d+'" stroke="#285650" stroke-width="2" fill="'+fill+'"/>';
 const circle=(a,b,r,fill,stroke='none')=>'<circle cx="'+a+'" cy="'+b+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>';
 const begin=(attr,id,aria)=>interactive?'<g '+attr+' data-id="'+id+'" role="button" tabindex="0" aria-label="'+x(aria)+'">':'<g>';
 const terminal=(n,j,a,b,clr,missing=false)=>{
  const target=j===null?'out':'in', name=j===null?n.name+' 輸出腳':n.name+' '+kinds[n.type][j]+' 輸入腳';
  if(interactive)return begin('data-terminal="'+target+'"'+(j===null?'':' data-pin-index="'+j+'"'),n.id,name)+
     '<circle class="terminal-hit" cx="'+a+'" cy="'+b+'" r="10" fill="transparent" stroke="none"/>'+
     '<g class="terminal-dot">'+circle(a,b,source===n.id&&j===null?5:3.5,missing?'#fff':clr,missing?'#a12b32':clr)+'</g></g>';
  return circle(a,b,3,missing?'white':clr,missing?'#a12b32':clr);
 };
 let traces='', blocks='';const wires=new Map();
 for(const n of sorted){
  const [a,b]=points.get(n.id);
  for(const [j,src] of n.pins.entries())if(src){
   const [sx,sy]=points.get(src), y=pinY(n,b,j), bend=a-15-j*8, ink=color(src);
   const path=sx+121<=a?'M'+(sx+101)+' '+(sy+21)+'H'+bend+'V'+y+'H'+a:
    'M'+(sx+101)+' '+(sy+21)+'h12V'+Math.max(20,Math.min(sy,b)-12-j*5)+'H'+(a-12)+'V'+y+'H'+a;
   if(!probe)traces+=line(path,ink);
   else {
    if(!wires.has(src))wires.set(src,[]);
    wires.get(src).push('<path class="probe-line" d="'+path+'" fill="none" stroke="'+ink+'" stroke-width="2"/><path class="probe-hit" d="'+path+'" fill="none" stroke="transparent" stroke-width="14"/>');
   }
  }
  const type=n.type, input=type==='INPUT', output=type==='OUTPUT', mux=type==='MUX', neg=['NOT','NAND','NOR'].includes(type);
  let ds='';
  if(input){
   ds=shape('M18 9 H57 L72 21 L57 33 H18 Z')+line('M72 21 H101');
  }else if(output){
   ds=shape('M26 9 H65 L80 21 L65 33 H26 Z')+line('M0 21 H26');
  }else if(mux){
   ds=shape('M24 0 L78 12 V31 L24 42 Z')+line('M0 8 H24 M0 22 H24 M0 36 H24 M78 21 H101')+
     text(30,13,'D0','font-size="10"')+text(30,24,'D1','font-size="10"')+text(30,36,'S','font-size="10"');
  }else if(['NOT','BUF'].includes(type)){
   ds=shape('M24 2 L74 21 L24 40 Z')+line('M0 21 H24 M'+(neg?84:74)+' 21 H101');
   if(neg)ds+=circle(79,21,5,'white','#285650');
  }else{
   const or=['OR','NOR','XOR'].includes(type);
   ds=shape(or?'M23 2 Q56 0 77 21 Q56 42 23 40 Q39 21 23 2 Z':'M25 2 H51 A19 19 0 0 1 51 40 H25 Z')+
      line('M0 14 H'+(or?30:25)+' M0 28 H'+(or?30:25)+' M'+(neg?(or?87:80):(or?77:70))+' 21 H101');
   if(type==='XOR')ds+=line('M16 2 Q32 21 16 40');
   if(neg)ds+=circle(or?82:75,21,5,'white','#285650');
  }
  const mark=selected===n.id&&interactive;
  blocks+='<g transform="translate('+a+' '+b+')">'+begin('data-component=""',n.id,'編輯 '+n.name)+
   '<rect class="component-hit" x="11" y="-18" width="82" height="64" rx="7" fill="'+(mark?'#e0f1eb':'transparent')+'" stroke="'+(mark?'#72a99c':'none')+'"/>'+
   ds+text(52,-6,n.name,'text-anchor="middle" font-size="13" font-weight="700"')+'</g>';
  for(const [j,src] of n.pins.entries())blocks+=terminal(n,j,0,pinY(n,0,j),src?color(src):'#a12b32',src===null);
  if(!output)blocks+=terminal(n,null,101,21,color(n.id));
  blocks+='</g>';
 }
 if(probe){
  const ordered=[...wires].sort(([a],[b])=>Number(a===selectedNet)-Number(b===selectedNet));
  traces=ordered.map(([id,paths])=>'<g data-probe-net="'+id+'" role="button" tabindex="0" aria-label="'+(netInspect?'查看 ':'量測 ')+x(sorted.find(n=>n.id===id).name)+' 網線" aria-pressed="'+(id===selectedNet)+'">'+paths.join('')+'</g>').join('');
 }
 const grid=interactive?'<defs><pattern id="schematic-grid" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#bdd5cf"/></pattern></defs><rect width="100%" height="100%" fill="url(#schematic-grid)" data-board=""/>':'';
 return '<svg xmlns="http://www.w3.org/2000/svg" role="'+(interactive||probe?'group':'img')+'" aria-label="目前邏輯電路接線圖" viewBox="0 0 '+W+' '+H+
  '" width="'+W+'" height="'+H+'" style="width:min(100%, '+W+'px);min-width:min('+W+'px, 420px)" font-family="system-ui,sans-serif" fill="#173d37">'+grid+traces+blocks+'<path data-wire-preview fill="none" stroke="#167b67" stroke-width="2.5" stroke-dasharray="6 4" pointer-events="none"/></svg>';
}
export function plot({x:ns,rows},selectedNet=null,{baseline=null}={}){
  const width=720, height=36+rows.length*57, tx=t=>144+t/7*544;
  const color=['#14655c','#784ea0','#325f99','#99531d'];
  let body='';
  for(let t=0;t<=7;t++){
    body+='<path d="M'+tx(t)+' 8V'+(height-28)+'" stroke="#d8e6e3"/><text x="'+tx(t)+'" y="'+(height-10)+'" text-anchor="middle">'+t+'</text>';
  }
  const prior=new Map((baseline?.rows??[]).map(row=>[row.id,row]));
  for(const [j,r] of rows.entries()){
    const base=45+j*57;
    const active=r.id===selectedNet, old=prior.get(r.id);
    const dashes=old&&baseline.x.length===old.values.length?
      '<polyline data-wave-baseline="'+x(r.id)+'" fill="none" stroke="#70419c" stroke-width="1.8" stroke-dasharray="4 3" points="'+baseline.x.map((t,i)=>tx(t).toFixed(2)+','+(base-old.values[i]*17).toFixed(2)).join(' ')+'"/>':'';
    body+='<g data-wave-id="'+x(r.id??'')+'"'+(active?' data-wave-selected="true"':'')+'>'+(active?'<rect x="3" y="'+(base-37)+'" width="704" height="47" rx="5" fill="#fff5e0"/>':'')+'<text x="12" y="'+(base-14)+'" font-weight="700">'+x(r.name)+'</text><text x="100" y="'+(base+3)+'" font-size="11">0 V</text><text x="100" y="'+(base-26)+'" font-size="11">1.8 V</text><path d="M144 '+base+'H688" stroke="#bbd0cb"/>'+
      '<polyline fill="none" stroke="'+(active?'#a45515':color[j%color.length])+'" stroke-width="2.2" points="'+ns.map((t,i)=>tx(t).toFixed(2)+','+(base-r.values[i]*17).toFixed(2)).join(' ')+'"/>'+dashes+'</g>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" font-family="system-ui,sans-serif" font-size="14" role="img" aria-label="共用時間軸的 CMOS 電壓波形">'+body+'<text x="692" y="'+(height-10)+'">ns</text></svg>';
}
export function waveCsv({x:ns,rows}){
  const header=s=>'"'+(/^[=+@\-\t\r]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';
  return 'time_ns,'+rows.map(r=>header(r.name+' [V]')).join(',')+'\n'+ns.map((q,i)=>[q,...rows.map(r=>r.values[i])].join(',')).join('\n')+'\n';
}
