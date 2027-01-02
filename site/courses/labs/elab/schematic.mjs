// 由定義自動畫電路圖。認得的 CMOS 級用導線畫；其餘元件逐個畫出，靠網路名稱相連。
import {KINDS,PIN_NAMES,withUnit} from './definition.mjs';
import {analyse} from './topology.mjs';
import {attrs,dot,esc,label,line,rect,sheet,wide,INK,MUTED} from './svg.mjs';
const H=84,middle={'text-anchor':'middle'},end={'text-anchor':'end'};
const amount=part=>withUnit(parseFloat(part.spice.value),part.kind==='res'?part.spice.value.endsWith('k')?'kohm':'ohm':part.spice.value.endsWith('p')?'pF':'fF');
const show=net=>net==='0'?'地':net, sized=part=>`W ${withUnit(parseFloat(part.spice.w),'um')}`;
// 通道左邊要放閘極和它的線名，右邊要放元件名和尺寸；兩顆並排時至少要隔這麼遠，字才不會疊在一起。
const leftOf=part=>53+wide(show(part.g)), rightOf=part=>8+Math.max(wide(part.id),wide(sized(part),12));
// 並排的電容要隔多遠，才放得下名稱和容值。
const spread=caps=>Math.max(72,...caps.map(part=>Math.ceil(34+Math.max(wide(part.id),wide(amount(part),12)))));
// 沒有電晶體的電阻電容線：電阻從訊號源一顆接一顆排開，電容都掛在電阻後面的節點上。回傳每個節點和它的電阻、電容；不是這種接法就回傳 null。
export function chain(circuit){
 const resistors=circuit.parts.filter(part=>part.kind==='res'), caps=circuit.parts.filter(part=>part.kind==='cap');
 if(!resistors.length||resistors.length+caps.length!==circuit.parts.length)return null;
 const touching=net=>resistors.filter(part=>part.p===net||part.n===net), starts=circuit.stimuli.map(item=>item.p).filter(net=>touching(net).length);
 if(starts.length!==1)return null;
 const seen=new Set([starts[0],'0']), used=new Set(), nodes=[];
 for(let net=starts[0];;){
  const next=touching(net).filter(part=>!used.has(part));
  if(!next.length)break;
  const [part]=next, to=part.p===net?part.n:part.p;
  if(next.length>1||seen.has(to))return null;
  used.add(part);seen.add(to);nodes.push({net:to,from:net,part,down:[],up:[]});net=to;
 }
 if(used.size!==resistors.length)return null;
 for(const part of caps){
  const node=nodes.find(item=>item.net===part.p||item.net===part.n), other=node&&(node.net===part.p?part.n:part.p);
  if(!node||other!=='0'&&seen.has(other))return null;
  (other==='0'?node.down:node.up).push(part);
 }
 return nodes;
}
// live=true 時加上可點的接腳（給編輯用）；文章裡的靜態圖不加。row 是一列最寬多少，放不下的級排到下一列。
export function schematicSvg(circuit,{alt,live=false,row=Infinity}={}){
 const {stages,loose,reasons}=analyse(circuit), pins=[];
 let W=128;
 const wire=(net,...points)=>line(points,{'data-net':net});
 const pin=(part,name,x,y)=>{if(live)pins.push(`<g class="pin" tabindex="0" role="button" data-pin="${esc(part.id+'.'+name)}" aria-label="${esc(`${part.id} ${PIN_NAMES[name]}，接 ${show(part[name])}`)}"><circle${attrs({cx:x,cy:y,r:15,fill:'transparent'})}/><circle class="pin-dot"${attrs({cx:x,cy:y,r:4.5})}/></g>`);};
 const ground=(x,y)=>line([[x-10,y],[x+10,y]])+line([[x-6,y+5],[x+6,y+5]])+line([[x-2,y+10],[x+2,y+10]]);
 // 通道畫在 x，閘極在左邊；top/bottom 是上下兩端接的網路。
 const transistor=(part,x,y,top,bottom,gate=true)=>{
  const upper=part.d===top&&part.s===bottom?'d':'s', lower=upper==='d'?'s':'d', p=part.kind==='pmos', stub=x-48;
  pin(part,upper,x,y-28);pin(part,lower,x,y+28);pin(part,'g',stub,y);
  return `<g data-part="${esc(part.id)}">`+wire(top,[x,y-H/2],[x,y-16],[x-18,y-16])+wire(bottom,[x,y+H/2],[x,y+16],[x-18,y+16])
   +line([[x-18,y-20],[x-18,y+20]],{'stroke-width':3.4,'data-channel':part.id})+line([[x-25,y-14],[x-25,y+14]],{'stroke-width':2.6})
   +(p?`<circle${attrs({cx:x-30,cy:y,r:4.4,fill:'#fff',stroke:INK,'stroke-width':1.8})}/>`:'')+wire(part.g,[stub,y],[p?x-35:x-25,y])
   +`<path class="flow" data-flow="${esc(part.id)}" data-upper="${upper}"${attrs({d:`M${x} ${y-H/2+2}V${y-16}H${x-12}V${y+16}H${x}V${y+H/2-2}`,fill:'none',stroke:'none'})}/>`
   +label(x+8,y-2,part.id,{'font-weight':700})+label(x+8,y+14,sized(part),{'font-size':12,fill:MUTED})
   +(gate?label(stub-5,y+5,show(part.g),end):'')+'</g>';
 };
 const size=tree=>{
  if(tree.part)return [1,1];
  const parts=(tree.series??tree.parallel).map(size), sum=i=>parts.reduce((total,item)=>total+item[i],0), max=i=>Math.max(...parts.map(item=>item[i]));
  return tree.series?[max(0),sum(1)]:[sum(0),max(1)];
 };
 // 畫一棵樹，上端 top、下端 bottom；cx 是中央導線的位置。
 function draw(tree,cx,y,top,bottom,gate){
  const [w,h]=size(tree);
  if(tree.part)return transistor(tree.part,cx,y+H/2,top,bottom,gate);
  if(tree.series){
   let at=y,net=top,body='';
   tree.series.forEach((child,index)=>{
    const next=index===tree.series.length-1?bottom:shared(child,tree.series[index+1],net);
    body+=draw(child,cx,at,net,next,true);at+=size(child)[1]*H;net=next;
   });
   return body;
  }
  let x=cx-w*W/2,body='';const centers=[];
  for(const child of tree.parallel){
   const [cw,ch]=size(child), center=x+cw*W/2;centers.push(center);
   body+=draw(child,center,y,top,bottom,true)+(ch<h?wire(bottom,[center,y+ch*H],[center,y+h*H]):'');x+=cw*W;
  }
  const span=[Math.min(cx,centers[0]),Math.max(cx,centers.at(-1))];
  return body+wire(top,[span[0],y],[span[1],y])+wire(bottom,[span[0],y+h*H],[span[1],y+h*H])+dot(cx,y)+dot(cx,y+h*H);
 }
 const leaves=tree=>tree.part?[tree.part]:(tree.series??tree.parallel).flatMap(leaves), nets=tree=>tree.part?[tree.part.d,tree.part.s]:(tree.series??tree.parallel).flatMap(nets);
 const shared=(a,b,before)=>nets(a).find(net=>net!==before&&nets(b).includes(net));
 let body='',x=0,height=0,widest=0,base0=0;
 const attached=new Set(), grounded=net=>circuit.parts.filter(part=>part.kind==='cap'&&!attached.has(part)&&(part.p===net&&part.n==='0'||part.n===net&&part.p==='0'));
 // 從 (ox,from) 往下畫一顆接地電容。
 const hang=(part,net,ox,from)=>{
  attached.add(part);
  const a=part.p===net?'p':'n', cap=from+34;
  pin(part,a,ox,from+12);pin(part,a==='p'?'n':'p',ox,cap+22);
  return `<g data-part="${esc(part.id)}">`+dot(ox,from)+wire(net,[ox,from],[ox,cap])+line([[ox-12,cap],[ox+12,cap]],{'stroke-width':3})+line([[ox-12,cap+7],[ox+12,cap+7]],{'stroke-width':3})
   +wire('0',[ox,cap+7],[ox,cap+28])+ground(ox,cap+28)+label(ox+16,cap-4,part.id,{'font-weight':700})+label(ox+16,cap+12,amount(part),{'font-size':12,fill:MUTED})+'</g>';
 };
 for(const stage of stages){
  const [pw,ph]=size(stage.pull.p),[nw,nh]=size(stage.pull.n), w=Math.max(pw,nw), caps=grounded(stage.out), step=spread(caps);
  const own=[...leaves(stage.pull.p),...leaves(stage.pull.n)], single=stage.pull.p.part&&stage.pull.n.part&&stage.pull.p.part.g===stage.pull.n.part.g;
  const left=Math.max(...own.map(leftOf));
  W=w>1?Math.max(128,Math.ceil(left+Math.max(...own.map(rightOf))+6)):128;
  const edge=Math.max(28,Math.ceil(left+(single?16:0)+4-W/2));
  if(x&&x+edge+w*W+(w>1?8:24)+caps.length*step+44>row){x=0;base0=height;}
  const cx=x+edge+w*W/2, top=base0+34, mid=top+ph*H, out=mid+14, low=out+14+nh*H;
  body+=line([[cx-26,top],[cx+26,top]],{'stroke-width':3,'data-net':stage.high})+label(cx,top-9,show(stage.high),middle)
   +draw(stage.pull.p,cx,top,stage.high,stage.out,!single)+wire(stage.out,[cx,mid],[cx,out+14])+draw(stage.pull.n,cx,out+14,stage.out,'0',!single)+wire('0',[cx,low],[cx,low+8])+ground(cx,low+8);
  if(single){
   const gx=cx-48, upper=top+H/2, lower=out+14+H/2, g=stage.pull.p.part.g;
   body+=wire(g,[gx,upper],[gx,lower])+wire(g,[gx-16,out],[gx,out])+dot(gx,out)+label(gx-21,out+5,show(g),{...end,'font-weight':700});
  }
  // 接在輸出和地之間的電容畫在輸出線上。
  let ox=cx+w*W/2+(w>1?8:24);
  body+=wire(stage.out,[cx,out],[ox+caps.length*step+6,out])+dot(cx,out);
  for(const part of caps){
   ox+=30;body+=hang(part,stage.out,ox,out);ox+=step-30;
  }
  body+=label(ox+12,out+5,show(stage.out),{'font-weight':700});
  // 下拉串聯中間的節點：標出名稱；有接地電容就接在那個節點上。
  let node=out+14, before=stage.out;
  (stage.pull.n.series??[]).forEach((child,index,list)=>{
   node+=size(child)[1]*H;
   if(index===list.length-1)return;
   const net=shared(child,list[index+1],before), side=cx+w*W/2+(w>1?8:24), held=grounded(net), gap=spread(held);
   before=net;
   body+=label(cx-7,node-6,show(net),{...end,'font-size':12,fill:MUTED});
   if(held.length)body+=wire(net,[cx,node],[side+30+(held.length-1)*gap,node])+dot(cx,node)+held.map((part,i)=>hang(part,net,side+30+i*gap,node)).join('');
   ox=Math.max(ox,side+held.length*gap);
  });
  x=ox+Math.max(44,Math.ceil(18+wide(show(stage.out))));widest=Math.max(widest,x);height=Math.max(height,low+30);
 }
 // 電阻電容線：主線由左到右，對地電容往下，接到別條線的電容往上。
 const nodes=chain(circuit);
 if(nodes){
  const lead=nodes[0].from, trunk=nodes.some(item=>item.up.length)?104:52;
  let at=Math.ceil(14+wide(show(lead))), low=trunk+20, part='';
  part+=label(at-6,trunk+5,show(lead),{...end,'font-weight':700});
  nodes.forEach(({net,from,part:res,down,up},index)=>{
   const last=index===nodes.length-1, box=at+Math.max(34,Math.ceil(wide(res.id)/2)), stop=box+44, node=stop+Math.max(44,Math.ceil(wide(amount(res),12)-30)), gap=spread([...down,...up]), tail=node+Math.max(0,Math.max(down.length,up.length)-1)*gap+(last?Math.max(54,gap-18):gap-20);
   attached.add(res);
   part+=`<g data-part="${esc(res.id)}">`+wire(from,[at,trunk],[box,trunk])+rect(box,trunk-8,44,16,{fill:'#fff',stroke:INK,'stroke-width':2.2})+label(box+4,trunk-34,res.id,{'font-weight':700})+label(box+4,trunk-18,amount(res),{'font-size':12,fill:MUTED})+'</g>'+wire(net,[stop,trunk],[tail,trunk]);
   pin(res,res.p===from?'p':'n',box-12,trunk);pin(res,res.p===from?'n':'p',stop+12,trunk);
   down.forEach((cap,i)=>{part+=hang(cap,net,node+i*gap,trunk);low=Math.max(low,trunk+82);});
   up.forEach((cap,i)=>{
    const ox=node+i*gap, near=cap.p===net?'p':'n', far=near==='p'?'n':'p', plate=trunk-34;
    attached.add(cap);pin(cap,near,ox,trunk-12);pin(cap,far,ox,plate-22);
    part+=`<g data-part="${esc(cap.id)}">`+dot(ox,trunk)+wire(net,[ox,trunk],[ox,plate])+line([[ox-12,plate],[ox+12,plate]],{'stroke-width':3})+line([[ox-12,plate-7],[ox+12,plate-7]],{'stroke-width':3})+wire(cap[far],[ox,plate-7],[ox,plate-38])
     +label(ox,plate-46,show(cap[far]),{...middle,'font-weight':700})+label(ox+16,plate-7,cap.id,{'font-weight':700})+label(ox+16,plate+9,amount(cap),{'font-size':12,fill:MUTED})+'</g>';
   });
   if(last)part+=label(tail+6,trunk+5,show(net),{'font-weight':700});
   else part+=label(node-8,trunk+18,show(net),{...end,'font-size':12,fill:MUTED});
   at=tail;
   if(last)widest=Math.ceil(tail+18+wide(show(net)));
  });
  body+=part;height=low;
 }
 // 其餘元件：一排四個，每個接腳旁寫出接到哪條線。
 const rest=[...loose,...circuit.parts.filter(part=>!part.kind.endsWith('mos')&&!attached.has(part))];
 const mos=rest.filter(part=>part.kind.endsWith('mos')), middleAt=Math.max(72,...mos.map(part=>Math.ceil(leftOf(part)+4))), pitch=Math.max(124,...mos.map(part=>Math.ceil(middleAt+rightOf(part)+2)));
 const columns=Math.max(pitch>124?2:3,Math.floor(Math.max(widest,340)/pitch)), base=height?height+14:10;
 rest.forEach((part,index)=>{
  const cx=(index%columns)*pitch+middleAt, y=base+Math.floor(index/columns)*138+66;
  if(part.kind.endsWith('mos')){
   const top=part.kind==='pmos'?'s':'d', bottom=top==='s'?'d':'s';
   body+=transistor(part,cx,y,part[top],part[bottom])+label(cx,y-H/2-6,show(part[top]),middle)+label(cx,y+H/2+15,show(part[bottom]),middle);
  }else{
   const shape=part.kind==='cap'?line([[cx-12,y-4],[cx+12,y-4]],{'stroke-width':3})+line([[cx-12,y+4],[cx+12,y+4]],{'stroke-width':3}):rect(cx-8,y-18,16,36,{fill:'#fff',stroke:INK,'stroke-width':2.2}), gap=part.kind==='cap'?4:18;
   body+=`<g data-part="${esc(part.id)}">`+wire(part.p,[cx,y-H/2],[cx,y-gap])+wire(part.n,[cx,y+gap],[cx,y+H/2])+shape+label(cx+16,y-2,part.id,{'font-weight':700})+label(cx+16,y+14,amount(part),{'font-size':12,fill:MUTED})+'</g>'
    +label(cx,y-H/2-6,show(part.p),middle)+label(cx,y+H/2+15,show(part.n),middle);
   pin(part,'p',cx,y-28);pin(part,'n',cx,y+28);
  }
 });
 const width=Math.max(widest,rest.length?Math.min(rest.length,columns)*pitch+14:0,300);
 height=rest.length?base+Math.ceil(rest.length/columns)*138+4:Math.max(height,60);
 return {svg:sheet(width,height,alt??circuit.title+'的電路圖',body+pins.join('')),reasons,stages};
}
