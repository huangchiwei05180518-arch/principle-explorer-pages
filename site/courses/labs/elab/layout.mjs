// 由定義畫單列 PMOS＋單列 NMOS 的示意版圖，並從畫好的圖形反推接線，和定義核對。
// 尺寸只為看懂擺法，未按製程比例；不做設計規則檢查。
import {analyse,gateOrder} from './topology.mjs';
import {dot,label,line,rect,sheet,INK,MUTED} from './svg.mjs';
const COLOR={well:'#e3ebfa',pdiff:'#9bd2b9',ndiff:'#94c3ed',poly:'#b54564',metal1:'#476985',metal2:'#c08a2d',oxide:'#eeb153'};
const PITCH=62,POLY=14,HALF=6,middle={'text-anchor':'middle'};
// 先排出每列的擴散段、閘極和接點，再畫圖。所有幾何都放進 shapes，核對時只看 shapes。
export function planLayout(circuit){
 const {stages,reasons}=analyse(circuit);
 if(stages.length!==1)return {reason:stages.length?'這一版一次只畫一級閘，這個電路有 '+stages.length+' 級。':'沒有可以自動排版圖的 CMOS 級。'+(reasons[0]??'')};
 if(circuit.parts.some(part=>part.kind.endsWith('mos')&&!stages[0].devices.includes(part)))return {reason:'有電晶體不屬於這一級。'+reasons[0]};
 const [stage]=stages, order=gateOrder(stage);
 if(order.reason)return {reason:order.reason};
 const shapes=[],labels=[], gaps=order.p.map((_,i)=>i>0&&(order.p[i-1].right!==order.p[i].left||order.n[i-1].right!==order.n[i].left));
 // 兩列共用閘極位置，任一列要斷開時兩列一起多留一格。
 const gate=[];
 order.p.forEach((_,i)=>gate.push(i?gate[i-1]+PITCH*(gaps[i]?1.75:1):86));
 const width=gate.at(-1)+110, size=part=>Math.min(58,26+8*Number.parseFloat(part.spice.w));
 const ph=Math.max(...order.p.map(item=>size(item.part))), nh=Math.max(...order.n.map(item=>size(item.part)));
 const pBottom=52+ph, contacts=[];
 const inner=new Set([...order.p,...order.n].flatMap(item=>[item.left,item.right]).filter(net=>![stage.high,stage.out,'0'].includes(net)));
 const ROWS={p:{items:order.p,layer:'pdiff'},n:{items:order.n,layer:'ndiff'}}, needs={};
 for(const [row,{items}] of Object.entries(ROWS)){
  const regions=[]; // 一塊擴散區的左右都可能是閘極
  items.forEach((item,i)=>{
   if(i&&items[i-1].right===item.left)regions.at(-1).x=(gate[i-1]+gate[i])/2;
   else regions.push({net:item.left,x:gate[i]-PITCH/2+2,start:true});
   regions.push({net:item.right,x:gate[i]+PITCH/2-2});
  });
  needs[row]=regions;
 }
 const places=net=>[...needs.p,...needs.n].filter(region=>region.net===net).length;
 const tracks=[...[...inner].filter(net=>needs.p.some(region=>region.net===net)),stage.out,...[...inner].filter(net=>needs.n.some(region=>region.net===net))].filter((net,i,all)=>all.indexOf(net)===i);
 const trackY=Object.fromEntries(tracks.map((net,i)=>[net,pBottom+34+i*20])), nTop=pBottom+34+tracks.length*20+34, nBottom=nTop+nh, height=nBottom+52;
 const add=(layer,x1,y1,x2,y2)=>shapes.push({layer,x1:Math.min(x1,x2),y1:Math.min(y1,y2),x2:Math.max(x1,x2),y2:Math.max(y1,y2)});
 const rails={p:[14,30],n:[height-30,height-14]};
 add('metal1',20,rails.p[0],width-20,rails.p[1]);add('metal1',20,rails.n[0],width-20,rails.n[1]);
 for(const [row,{items,layer}] of Object.entries(ROWS)){
  const edge=row==='p'?pBottom:nTop, far=(item,sign=1)=>row==='p'?edge-size(item.part)*sign:edge+size(item.part)*sign;
  items.forEach((item,i)=>{
   const joinLeft=i&&items[i-1].right===item.left, joinRight=i<items.length-1&&item.right===items[i+1].left;
   add(layer,joinLeft?(gate[i-1]+gate[i])/2:gate[i]-PITCH/2-10,edge,joinRight?(gate[i]+gate[i+1])/2:gate[i]+PITCH/2+10,far(item));
  });
  const y=row==='p'?pBottom-13:nTop+13;
  for(const {net,x} of needs[row]){
   const rail=net===(row==='p'?stage.high:'0');
   if(!rail&&net!==stage.out&&places(net)===1)continue; // 串聯中間點共用擴散區，不必接金屬
   add('contact',x-4.5,y-4.5,x+4.5,y+4.5);contacts.push({x,y,net,row});
    const target=rail?rails[row][row==='p'?0:1]:trackY[net];
   add('metal1',x-HALF-1,y+(target>y?-HALF-1:HALF+1),x+HALF+1,target);
  }
 }
 // 同一條線的接點若不在同一直線上，用第二層金屬橫向相連。
 for(const net of tracks){
  const xs=[...new Set(contacts.filter(item=>item.net===net).map(item=>item.x))];
  if(!xs.length)continue;
  const y=trackY[net], out=net===stage.out;
  if(xs.length>1){for(const x of xs)add('via',x-4,y-4,x+4,y+4);add('metal2',Math.min(...xs)-HALF,y-HALF,Math.max(...xs)+HALF,y+HALF);}
  if(out){const right=Math.max(...xs);add(xs.length>1?'metal2':'metal1',right,y-HALF,width-34,y+HALF);labels.push({net,x:width-30,y:y+5});}
 }
 order.p.forEach((item,i)=>{
  add('poly',gate[i]-POLY/2,pBottom-ph-12,gate[i]+POLY/2,nBottom+12);
 });
 return {stage,order,gate,width,height,shapes,labels,contacts,pBottom,nTop,nBottom,rails,ph,nh};
}
// 只從矩形重建接線：擴散區被多晶矽切開，接點和通孔連接不同層。再檢查和定義是否一一對應。
export function checkLayout(plan){
 const nodes=[], problems=[], over=(a,b)=>a.x1<b.x2&&b.x1<a.x2&&a.y1<b.y2&&b.y1<a.y2;
 const polys=plan.shapes.filter(item=>item.layer==='poly');
 for(const shape of plan.shapes){
  if(!shape.layer.endsWith('diff')){nodes.push(shape);continue;}
  let pieces=[shape];
  for(const poly of polys)pieces=pieces.flatMap(piece=>over(piece,poly)?[{...piece,x2:poly.x1},{...piece,x1:poly.x2}].filter(item=>item.x2>item.x1):[piece]);
  nodes.push(...pieces);
 }
 const parent=nodes.map((_,i)=>i), find=i=>parent[i]===i?i:parent[i]=find(parent[i]);
 const touch=(a,b)=>a.x1<=b.x2&&b.x1<=a.x2&&a.y1<=b.y2&&b.y1<=a.y2;
 const joins=(a,b)=>a.layer===b.layer?touch(a,b):over(a,b)&&[['contact','pdiff'],['contact','ndiff'],['contact','poly'],['contact','metal1'],['via','metal1'],['via','metal2']].some(([x,y])=>a.layer===x&&b.layer===y||a.layer===y&&b.layer===x);
 nodes.forEach((a,i)=>{for(let j=0;j<i;j++)if(joins(a,nodes[j]))parent[find(i)]=find(j);});
 const netOf=new Map(), rootOf=new Map();
 const claim=(root,net,where)=>{
  if(netOf.has(root)&&netOf.get(root)!==net)problems.push(`${where}：${net} 和 ${netOf.get(root)} 短路`);
  else if(rootOf.has(net)&&rootOf.get(net)!==root)problems.push(`${where}：${net} 斷線`);
  netOf.set(root,net);rootOf.set(net,root);
 };
 const at=(layer,x,y)=>{const i=nodes.findIndex(item=>item.layer===layer&&x>=item.x1&&x<=item.x2&&y>=item.y1&&y<=item.y2);return i<0?null:find(i);};
 claim(at('metal1',30,plan.rails.p[0]+4),plan.stage.high,'電源線');claim(at('metal1',30,plan.rails.n[0]+4),'0','接地線');
 for(const [row,layer,y] of [['p','pdiff',plan.pBottom-5],['n','ndiff',plan.nTop+5]])plan.order[row].forEach((item,i)=>{
  const x=plan.gate[i], sides=[at(layer,x-POLY/2-2,y),at(layer,x+POLY/2+2,y)];
  if(sides.includes(null)||at('poly',x,y)===null){problems.push(item.part.id+' 沒有形成電晶體');return;}
  // 源極和汲極在版圖上可以對調，順序以排列結果為準，但兩端必須正好是定義裡的兩條線。
  if([item.left,item.right].sort().join()!==[item.part.d,item.part.s].sort().join())problems.push(item.part.id+' 的源汲極和定義不同');
  claim(sides[0],item.left,item.part.id);claim(sides[1],item.right,item.part.id);
 });
 plan.gate.forEach((x,i)=>{if(plan.order.p[i].part.g!==plan.order.n[i].part.g)problems.push(`第 ${i+1} 條閘極上下不同名`);});
 return problems;
}
export function layoutSvg(circuit,{alt,cut='n'}={}){
 const plan=planLayout(circuit);
 if(plan.reason)return plan;
 const problems=checkLayout(plan);
 if(problems.length)return {reason:'版圖和接線核對不符，先不顯示：'+problems[0]};
 const {shapes,gate,order,width,height,stage}=plan, draw=layer=>shapes.filter(item=>item.layer===layer).map(item=>rect(item.x1,item.y1,item.x2-item.x1,item.y2-item.y1,{fill:COLOR[layer]??INK,'fill-opacity':layer.startsWith('metal')?.82:undefined,'data-layer':layer})).join('');
 const name=net=>net==='0'?'GND':net, cutY=cut==='p'?plan.pBottom-13:plan.nTop+13;
 let body=rect(12,38,width-24,plan.pBottom-38+14,{fill:COLOR.well,stroke:'#a9bbdc','stroke-dasharray':'4 3'})+label(18,plan.pBottom+10,'n 井',{'font-size':12,fill:MUTED})
  +draw('pdiff')+draw('ndiff')+draw('poly')+draw('metal1')+draw('metal2')
  +shapes.filter(item=>item.layer==='contact'||item.layer==='via').map(item=>rect(item.x1,item.y1,item.x2-item.x1,item.y2-item.y1,{fill:item.layer==='via'?'#fff3d6':'#fff',stroke:INK,'stroke-width':1.2})).join('')
  +label(26,27,name(stage.high),{fill:'#fff','font-weight':700,'font-size':12})+label(26,height-18,'GND',{fill:'#fff','font-weight':700,'font-size':12})
  +plan.labels.map(item=>label(item.x,item.y,item.net,{'font-weight':700})).join('')
  +gate.map((x,i)=>label(x+POLY/2+3,plan.nBottom+12,order.p[i].part.g,{'font-weight':700,fill:COLOR.poly})).join('')
  +line([[2,cutY],[width-2,cutY]],{stroke:'#333','stroke-dasharray':'7 4','stroke-width':1.3});
 // 剖面與俯視圖使用同一組水平位置。
 const row=cut==='p'?order.p:order.n, base=height+48, fill=cut==='p'?COLOR.pdiff:COLOR.ndiff, edge=cut==='p'?'pdiff':'ndiff';
 body+=label(12,height+20,`沿虛線的剖面（${cut==='p'?'PMOS':'NMOS'}）`,{'font-weight':700})
  +rect(12,base+18,width-24,58,{fill:'#e9eee9',stroke:'#a9b7ae'})+(cut==='p'?rect(16,base+18,width-32,44,{fill:COLOR.well}):'')
  +shapes.filter(item=>item.layer===edge).map(item=>rect(item.x1,base+18,item.x2-item.x1,17,{fill})).join('')
  +gate.map((x,i)=>rect(x-POLY/2-1,base+18,POLY+2,18,{fill:cut==='p'?COLOR.well:'#e9eee9'})+rect(x-POLY/2,base+14,POLY,4,{fill:COLOR.oxide})+rect(x-POLY/2,base-3,POLY,17,{fill:COLOR.poly})+label(x,base-7,row[i].part.g,{...middle,'font-weight':700,'font-size':12})).join('')
  +plan.contacts.filter(item=>item.row===cut).map(item=>rect(item.x-4,base-2,8,20,{fill:COLOR.metal1})+label(item.x,base-7,name(item.net),{...middle,'font-size':12})).join('')
  +label(18,base+(cut==='p'?57:70),cut==='p'?'n 井':'p 型基板',{'font-size':12,fill:MUTED});
 const keys=[['p+ 擴散',COLOR.pdiff],['n+ 擴散',COLOR.ndiff],['多晶矽',COLOR.poly],['金屬',COLOR.metal1],...(shapes.some(item=>item.layer==='metal2')?[['金屬 2',COLOR.metal2]]:[])];
 const wide=Math.max(width,240), perRow=Math.floor((wide-10)/74), legend=base+96;
 body+=keys.map(([text,color],i)=>{const x=12+(i%perRow)*74,y=legend+Math.floor(i/perRow)*20;return rect(x,y-10,11,11,{fill:color})+label(x+15,y,text,{'font-size':12});}).join('');
 const bottom=legend+Math.floor((keys.length-1)/perRow)*20+20;
 body+=label(12,bottom,'示意，未按製程比例',{'font-size':12,fill:MUTED});
 return {svg:sheet(wide,bottom+12,alt??circuit.title+'的示意版圖',body),plan,breaks:order.breaks};
}
