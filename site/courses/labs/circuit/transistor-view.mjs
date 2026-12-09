import {compoundMosGraph} from './compound-mos-model.mjs';
import {spiceProject} from "./project.mjs?v=cmos-workbench-1";
import {escape as esc} from "../../../vlsi-test/circuit-editor/schematic.mjs";

export const supported=new Set(["NOT","NAND","NOR"]);
export const schematicSupported=new Set([...supported,"AND","OR"]);
// Only the device graph fed to SPICE may supply this teaching view.
export function modelOf(project,id){
 const n=project.nodes.find(n=>n.id===id);
 if(!n||!supported.has(n.type))throw Error("先從完成接線的 NOT、NAND 或 NOR 選一個。");
 const {devices,deck}=spiceProject(project);
 const names=new Map(project.nodes.map(v=>['z'+v.id,v.name]));
 const local=devices.filter(d=>d.owner===id);
 return stageModel(n.name+' · '+n.type,local,'z'+n.id,names,deck);
}
function stageModel(title,local,output,names,deck){
 function bank(pol,top,bottom){
  const side=local.filter(d=>d.polarity===pol);
  const up=d=>pol==="P"?d.s:d.d, down=d=>pol==="P"?d.d:d.s;
  if(side.every(d=>up(d)===top&&down(d)===bottom))return {parallel:true,side,top,bottom};
  const first=side.find(d=>up(d)===top);
  const second=side.find(d=>d!==first&&up(d)===down(first??{})&&down(d)===bottom);
  if(first&&second&&side.length===2)return {parallel:false,side:[first,second],top,bottom,between:down(first)};
  throw Error("這組電晶體接線尚無對應的圖面。");
 }
 const alias=net=>names.get(net)??(net==="0"?"GND":net.toUpperCase());
 const sameInputs=[...new Set(local.map(d=>d.g))];
 return {title,p:bank("P","VDD",output),n:bank("N",output,"0"),output,alias,deck,inputs:sameInputs};
}

export function transistorDiagram(model,symbols,inputPort=null){
 const {p,n,output,alias}=model, ink="#234f48", bg="#f7fcf9";
 const text=(x,y,v,attrs='')=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+esc(String(v))+'</text>';
 const line=(d,net)=>'<path d="'+d+'" stroke="'+ink+'" fill="none" stroke-width="2.5" data-net="'+esc(net)+'"/>';
 const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3.8" fill="'+ink+'"/>';
 const mid='text-anchor="middle"',end='text-anchor="end"';
 function bank(b,a,z,upper){
  const slots=b.side.length===1?[252]:[170,354], center=252;
  const yy=b.parallel?[(a+z)/2,(a+z)/2]:[a+35,z-35];
  let body='';
  const trans=(t,x,y)=>{
   const ty=t.polarity.toLowerCase(), offset=symbols.gateOffset(ty);
   const g=x-offset;
   return '<g data-cmos-device="'+t.id+'" data-drain="'+t.d+'" data-gate="'+t.g+'" data-source="'+t.s+'">'+symbols.transistor({id:t.id,type:ty,x,y})+'</g>'+
    (inputPort===t.g?line("M120 "+y+"H"+g,t.g):line("M"+(g-13)+" "+y+"h13",t.g)+text(g-18,y+5,alias(t.g),end))+
    text(x+12,y+5,ty.toUpperCase()+"MOS",'font-size="14"');
  };
  if(b.parallel){
   if(b.side.length>1)body+=line("M"+slots[0]+" "+a+"H"+slots[1],b.top)+line("M"+slots[0]+" "+z+"H"+slots[1],b.bottom)+dot(center,a)+dot(center,z);
   for(const [i,d] of b.side.entries()){
    const x=slots[i],y=yy[i];
    body+=line("M"+x+" "+a+"V"+(y-16),b.top)+trans(d,x,y)+line("M"+x+" "+(y+16)+"V"+z,b.bottom);
   }
  }else{
   body+=line("M"+center+" "+a+"V"+(yy[0]-16),b.top)+trans(b.side[0],center,yy[0])+
    line("M"+center+" "+(yy[0]+16)+"V"+(yy[1]-16),b.between)+trans(b.side[1],center,yy[1])+
    line("M"+center+" "+(yy[1]+16)+"V"+z,b.bottom)+text(center+8,(a+z)/2+5,alias(b.between),'font-size="13"');
  }
  return text(16,(a+z)/2,upper?"上拉":"下拉",'font-size="15" font-weight="700"')+body;
 }
 const junction=211;
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 474 415" role="img" aria-label="'+esc(model.title+' 的 CMOS 接線圖')+'" font-family="system-ui,sans-serif" font-size="16" fill="'+ink+'">'+
 '<style>.mos-device path,.gate-bubble{stroke:'+ink+';stroke-width:2.5;fill:none}.gate-bubble{fill:'+bg+'}</style><rect width="474" height="415" fill="'+bg+'"/>'+
 text(252,39,"VDD",mid)+bank(p,56,junction,true)+bank(n,junction,370,false)+line("M252 211H422",output)+dot(252,211)+text(417,199,alias(output),end)+
 (inputPort?line("M0 211H120V133.5M120 211V290.5",inputPort)+dot(120,211):"")+
 line("M252 370v8m-10 0h20m-16 5h12m-8 5h4","0")+text(252,406,"GND",mid)+'</svg>';
}

export function compoundModelOf(project,id){
 const n=project.nodes.find(g=>g.id===id);
 if(!n)throw Error("請選擇要查看的閘。");
 const emitted=spiceProject(project),result=compoundMosGraph(n,emitted);
 const names=new Map(project.nodes.map(g=>['z'+g.id,g.name]));
 names.set(result.link.net,'級間 '+result.link.net);
 return {...result,title:n.name+' · '+n.type,models:result.stages.map(st=>stageModel(st.kind,st.devices,st.output,names,emitted.deck))};
}
export function compoundTransistorDiagram(model,symbols){
 const net=esc(model.link.net), pair=model.models.map((m,i)=>'<svg x="'+(i===0?0:490)+'" y="48" width="474" height="415" viewBox="0 0 474 415" data-mos-stage="'+esc(model.stages[i].id)+'" aria-label="'+esc(m.title)+'">'+transistorDiagram(m,symbols,i===1?model.link.net:null).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')+'</svg>');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 964 476" role="img" aria-label="'+esc(model.title+' 的兩級 CMOS 電晶體圖')+'" font-family="system-ui,sans-serif" fill="#234f48"><rect width="964" height="476" fill="#f7fcf9"/><text x="26" y="28" font-size="19" font-weight="700">第 1 級：'+model.stages[0].kind+'</text><text x="515" y="28" font-size="19" font-weight="700">第 2 級：NOT</text>'+pair.join('')+'<path d="M422 259H490" data-net="'+net+'" data-interstage="'+net+'" fill="none" stroke="#234f48" stroke-width="2.5"/></svg>';
}
