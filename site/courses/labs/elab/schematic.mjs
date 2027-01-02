// 由定義自動畫電路圖。認得的 CMOS 級用導線畫；其餘元件逐個畫出，靠網路名稱相連。
import {COLORS,KINDS,PIN_NAMES,withUnit} from './definition.mjs';
import {analyse} from './topology.mjs';
import {attrs,dot,esc,label,line,rect,sheet,wide,INK,MUTED} from './svg.mjs';
const H=84,middle={'text-anchor':'middle'},end={'text-anchor':'end'};
// 一萬歐姆以上改寫成 kΩ。
const amount=part=>part.kind==='res'&&/^\d{5,}$/.test(part.spice.value)?withUnit(part.spice.value/1000,'kohm'):withUnit(parseFloat(part.spice.value),part.kind==='res'?part.spice.value.endsWith('k')?'kohm':'ohm':part.spice.value.endsWith('p')?'pF':'fF');
const plain=net=>net==='0'?'地':net, sized=part=>`W ${withUnit(parseFloat(part.spice.w),'um')}`;
// 相對閘寬：把寬度除以一單位的寬度，寫成分數，例如 2/3。
export const fraction=value=>{for(let d=1;d<=24;d++){const n=Math.round(value*d);if(n>0&&Math.abs(value*d-n)<1e-9)return d===1?String(n):`${n}/${d}`;}throw Error(`相對閘寬 ${value} 寫不成簡單的分數。`);};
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
// 傳輸電晶體：訊號從源極和汲極之間穿過。同兩端的一顆 NMOS 加一顆 PMOS 合成一條支路（傳輸閘），同一個輸出的支路排在一起。
// 回傳由上到下的支路 {from,to,nmos,pmos}；有一顆電晶體不是這種接法就回傳 null。
export function passes(circuit,{stages,loose}=analyse(circuit)){
 const driven=new Set(circuit.stimuli.map(item=>item.p)), rails=new Set(['0',...circuit.supply]), outs=new Set(stages.map(stage=>stage.out)), rows=[];
 const source=net=>driven.has(net)||outs.has(net);
 for(const part of loose){
  const [from,to]=source(part.d)?[part.d,part.s]:[part.s,part.d];
  if(!source(from)||source(to)||rails.has(from)||rails.has(to)||(part.kind==='nmos'?part.b!=='0':!circuit.supply.includes(part.b)))return null;
  const same=rows.find(row=>row.from===from&&row.to===to&&!row[part.kind]);
  if(same)same[part.kind]=part;else rows.push({from,to,[part.kind]:part});
 }
 if(!rows.length)return null;
 const order=key=>[...new Set(rows.map(row=>row[key]))], first=order('to');
 rows.sort((a,b)=>first.indexOf(a.to)-first.indexOf(b.to));
 // 同一個輸入的支路也要相鄰，左邊的線才不會穿過別的支路。
 const ends=rows.map(row=>row.from);
 return ends.some((net,index)=>ends.indexOf(net)!==index&&ends[index-1]!==net)?null:rows;
}
// 回授迴路：資料經一顆傳輸閘進到 X，兩顆反相器再經另一顆傳輸閘接回 X，第三顆反相器從兩級中間接到輸出。
// 每顆電晶體都要用到，其餘只能是對地的電容和電阻；不是這種接法就回傳 null。閘極接到哪條線不管，照實畫。
export function latch(circuit,found=analyse(circuit)){
 const {stages}=found, rows=passes(circuit,found), single=stage=>stage.pull.p.part&&stage.pull.n.part&&stage.pull.p.part.g===stage.pull.n.part.g;
 if(rows?.length!==2||stages.length!==3||!stages.every(single)||!rows.every(row=>row.nmos&&row.pmos&&row.to===rows[0].to))return null;
 const x=rows[0].to, input=stage=>stage.pull.n.part.g, back=rows.find(row=>stages.some(stage=>stage.out===row.from)), into=rows.find(row=>row!==back);
 const first=stages.filter(stage=>input(stage)===x), second=stages.find(stage=>stage.out===back?.from), third=stages.find(stage=>stage!==first[0]&&stage!==second);
 if(!back||first.length!==1||!second||second===first[0]||input(second)!==first[0].out||input(third)!==first[0].out||stages.some(stage=>stage.out===into.from))return null;
 const extra=circuit.parts.filter(part=>!part.kind.endsWith('mos')), nets=[into.from,x,...stages.map(stage=>stage.out)];
 if(!extra.every(part=>part.p==='0'&&nets.includes(part.n)||part.n==='0'&&nets.includes(part.p)))return null;
 return {into,back,first:first[0],second,third,x,extra};
}
// 穩定輸入下，把每顆電晶體當成開關：NMOS 閘極為 1 時導通，PMOS 閘極為 0 時導通。沿上拉和下拉兩棵樹看哪一邊接通，得到輸出。
// 只認一級靜態 CMOS 閘；閘極不是輸入、兩邊同時通或同時不通，都直接報錯，不猜。
export function switches(circuit,state,{stages,loose}=analyse(circuit)){
 const fail=why=>{throw Error(`${circuit.title}：${why}，標不出導通狀態。`);};
 if(stages.length!==1||loose.length||circuit.parts.some(part=>part.kind==='res'))fail('不是單獨一級靜態 CMOS 閘');
 const level=net=>net==='0'?0:circuit.supply.includes(net)?1:state[net]??fail(`閘極接的 ${net} 沒有給 0 或 1`);
 const on=new Map(circuit.parts.filter(part=>part.kind.endsWith('mos')).map(part=>[part.id,level(part.g)===(part.kind==='nmos'?1:0)]));
 const through=tree=>tree.part?on.get(tree.part.id):tree.series?tree.series.every(through):tree.parallel.some(through);
 const [{pull,out}]=stages, up=through(pull.p), down=through(pull.n);
 if(up===down)fail(up?'上拉和下拉同時接通':'上拉和下拉都沒有接通');
 return {on,out,value:up?1:0};
}
// 回授：這顆電晶體的閘極由後一級的輸出控制，後一級的輸入又是這顆電晶體所在那一級的輸出，剛好一圈。不是這種接法就報錯，不畫假的線。
export function feedbackLoop(circuit,id,{stages}=analyse(circuit)){
 const own=tree=>(tree.series??[tree]).map(item=>item.part), branches=stage=>(stage.pull.p.parallel??[]).map(own), from=stages.find(stage=>branches(stage).some(list=>list.some(item=>item?.id===id))), part=circuit.parts.find(item=>item.id===id), to=stages.find(stage=>stage.out===part?.g);
 const input=to?.pull.n.part?.g;
 if(!from||!to||from===to||input!==from.out||to.pull.p.part?.g!==input||stages.length!==2)throw Error(`${circuit.title}：${id} 沒有和後一級接成一圈，畫不出回授線。`);
 return {part,from,to,branch:branches(from).find(list=>list.includes(part))};
}
// labels 可以換掉圖上顯示的線名，例如 SB 顯示成 S̄；接線仍照原本的名字。names 換掉元件名。feedback 寫一顆 PMOS，會把它的閘極朝右，用綠線接回後一級的輸出。large=true 時尺寸和元件名一樣大。title 是整張圖的標題。only 只畫列出的這幾級（用輸出的線名指定），給一份定義裡放兩種接法時分開畫。heads 替每一級寫標題（用輸出的線名指定），並把各級排緊、排成一列，方便左右對照。shown 是課文裡最寬幾 px，字放大到和波形圖差不多。gates=true 改畫閘級圖：反相器畫三角形，傳輸閘畫方塊，輸出接回輸入的線也畫出來。live=true 時加上可點的接腳（給編輯用）；文章裡的靜態圖不加。row 是一列最寬多少，放不下的級排到下一列。
export function schematicSvg(circuit,{alt,live=false,row=Infinity,labels={},shown=0,gates=false,state,widthUnit,names={},feedback,large=false,heads,title,only}={}){
 if(only){
  const {stages}=analyse(circuit), kept=only.map(net=>stages.find(stage=>stage.out===net)??(()=>{throw Error(`${circuit.title}：找不到輸出是 ${net} 的那一級。`);})()), devices=kept.flatMap(stage=>stage.devices), nets=new Set(devices.flatMap(part=>[part.d,part.s]).filter(net=>net!=='0'&&!circuit.supply.includes(net)));
  circuit={...circuit,parts:circuit.parts.filter(part=>devices.includes(part)||!part.kind.endsWith('mos')&&(nets.has(part.p)||nets.has(part.n)))};
 }
 const {stages,loose,reasons}=analyse(circuit), loop=latch(circuit,{stages,loose}), pins=[], show=net=>labels[net]??plain(net), logic=state&&switches(circuit,state,{stages,loose});
 // 三顆以上並排的導通狀態圖，輸入名寫在閘極線上面，欄距縮小，手機上字才夠大。
 let tight=false;
 const SMALL=large?14:12, called=part=>names[part.id]??part.id, back=feedback?feedbackLoop(circuit,feedback,{stages}):null, flipped=back?.branch??[];let turn=null;
 // 通道比最短的長時，多寫一行 L；回授支路裡有長有短時，每顆都寫。
 const lengths=circuit.parts.filter(part=>part.kind.endsWith('mos')).map(part=>parseFloat(part.spice.l)), shortest=Math.min(...lengths), long=part=>parseFloat(part.spice.l)>shortest, lengthy=part=>long(part)||flipped.includes(part)&&flipped.some(long), lengthOf=part=>`L ${withUnit(parseFloat(part.spice.l),'um')}`;
 // 通道左邊要放閘極和它的線名，右邊要放元件名和尺寸；兩顆並排時至少要隔這麼遠，字才不會疊在一起。
 const sizeOf=part=>large&&!lengthy(part)?sized(part).slice(2):sized(part), rightOf=part=>8+Math.max(wide(called(part)),...[sizeOf(part),...(lengthy(part)?[lengthOf(part)]:[])].map(text=>wide(text,SMALL)));
 // 並排的電容要隔多遠，才放得下名稱和容值。
 const spread=caps=>Math.max(72,...caps.map(part=>Math.ceil(34+Math.max(wide(called(part)),wide(amount(part),SMALL)))));
 // 導通狀態圖：輸入和輸出的線名後面寫 0 或 1，尺寸的位置改寫 ON／OFF；負載電容和內部線名不畫。
 const named=net=>logic&&(net===logic.out||Object.hasOwn(state,net))?`${show(net)}＝${state[net]??logic.value}`:show(net), leftOf=part=>(tight?34:53)+wide(named(part.g));
 const relative=part=>`${part.kind==='pmos'?'P':'N'}：${fraction(parseFloat(part.spice.w)/widthUnit)}`;
 // 標相對閘寬的圖，替代文字也要寫出同一種電晶體、同樣的分數，例如「PMOS 寬 2/3」。
 if(widthUnit&&alt)for(const part of circuit.parts)if(part.kind.endsWith('mos')){const said=`${part.kind.toUpperCase()} 寬 ${relative(part).slice(2)}`;if(!alt.split(/[，；。]/).some(piece=>piece.endsWith(said)))throw Error(`${circuit.title}：替代文字要寫出「${said}」。`);}
 let W=128;
 // 導線、接腳和對外接點的座標也一併交回，平台用它推算每一段的電流（flow.mjs）。對外接點是電源軌、地，和訊號從線名接進來的那一端。
 const wires=[], pinned=[], ports=[], port=(net,x,y)=>{ports.push({net,at:[x,y]});return '';};
 const wire=(net,...points)=>{wires.push({net,points});return line(points,{'data-net':net});};
 const pin=(part,name,x,y)=>{pinned.push({part:part.id,name,net:part[name],at:[x,y]});if(live)pins.push(`<g class="pin" tabindex="0" role="button" data-pin="${esc(part.id+'.'+name)}" aria-label="${esc(`${part.id} ${PIN_NAMES[name]}，接 ${show(part[name])}`)}"><circle${attrs({cx:x,cy:y,r:15,fill:'transparent'})}/><circle class="pin-dot"${attrs({cx:x,cy:y,r:4.5})}/></g>`);};
 const ground=(x,y)=>port('0',x,y)+line([[x-10,y],[x+10,y]])+line([[x-6,y+5],[x+6,y+5]])+line([[x-2,y+10],[x+2,y+10]]);
 // 通道畫在 x，閘極在左邊；top/bottom 是上下兩端接的網路。
 const transistor=(part,x,y,top,bottom,gate=true)=>{
  const upper=part.d===top&&part.s===bottom?'d':'s', lower=upper==='d'?'s':'d', p=part.kind==='pmos', stub=x-48;
  pin(part,upper,x,y-28);pin(part,lower,x,y+28);pin(part,'g',flipped.includes(part)?x+48:stub,y);
  // 回授那條支路左右翻過來：閘極朝右，名稱和尺寸寫在左邊。接回授的那顆，閘極的線等後一級畫好再接；同一支路的其他顆照實接。
  if(flipped.includes(part)){
   if(part===back.part)turn={x:x+48,y};
   return `<g data-part="${esc(part.id)}">`+wire(top,[x,y-H/2],[x,y-16],[x+18,y-16])+wire(bottom,[x,y+H/2],[x,y+16],[x+18,y+16])+line([[x+18,y-20],[x+18,y+20]],{'stroke-width':3.4,'data-channel':part.id})+line([[x+25,y-14],[x+25,y+14]],{'stroke-width':2.6})
    +`<circle${attrs({cx:x+30,cy:y,r:4.4,fill:'#fff',stroke:INK,'stroke-width':1.8})}/>`+label(x-8,y-2,called(part),{...end,'font-weight':700})+label(x-8,y+14,sizeOf(part),{...end,'font-size':SMALL,fill:MUTED})+(lengthy(part)?label(x-8,y+29,lengthOf(part),{...end,'font-size':SMALL,fill:MUTED}):'')
    +(part===back.part?'':part.g==='0'?wire('0',[x+35,y],[x+48,y],[x+48,y+12])+ground(x+48,y+12):wire(part.g,[x+35,y],[x+48,y])+label(x+53,y+5,show(part.g)))+(part===flipped.at(-1)?'':label(x+8,y+H/2+5,show(bottom),{'font-size':SMALL,fill:MUTED}))+'</g>';
  }
  return `<g data-part="${esc(part.id)}">`+wire(top,[x,y-H/2],[x,y-16],[x-18,y-16])+wire(bottom,[x,y+H/2],[x,y+16],[x-18,y+16])
   +line([[x-18,y-20],[x-18,y+20]],{'stroke-width':3.4,'data-channel':part.id})+line([[x-25,y-14],[x-25,y+14]],{'stroke-width':2.6})
   +(p?`<circle${attrs({cx:x-30,cy:y,r:4.4,fill:'#fff',stroke:INK,'stroke-width':1.8})}/>`:'')+wire(part.g,[stub,y],[p?x-35:x-25,y])
   +`<path class="flow" data-flow="${esc(part.id)}" data-upper="${upper}"${attrs({d:`M${x} ${y-H/2+2}V${y-16}H${x-12}V${y+16}H${x}V${y+H/2-2}`,fill:'none',stroke:'none'})}/>`
   +(logic?.on.get(part.id)?line([[x,y-16],[x-18,y-16],[x-18,y+16],[x,y+16]],{stroke:p?COLORS.green:COLORS.orange,'stroke-width':5,'data-on':part.id}):'')
   +label(x+8,y-2,called(part),{'font-weight':700})+(logic?label(x+8,y+14,logic.on.get(part.id)?'ON':'OFF',logic.on.get(part.id)?{'font-size':tight?14:13,'font-weight':700,fill:p?COLORS.green:COLORS.orange}:{'font-size':tight?14:13,fill:MUTED}):widthUnit?label(x+8,y+15,relative(part)):label(x+8,y+14,sizeOf(part),{'font-size':SMALL,fill:MUTED})+(lengthy(part)?label(x+8,y+29,lengthOf(part),{'font-size':SMALL,fill:MUTED}):''))
   +(gate?part.g==='0'?wire('0',[stub,y],[stub,y+12])+ground(stub,y+12):tight?label(x-34,y-9,named(part.g),end):label(stub-5,y+5,named(part.g),end):'')+'</g>';
 };
 // 閘級圖：上排由左到右是 D、傳輸閘、X、反相器、反相器、Q；下排由右到左是回授的反相器和傳輸閘，再往上接回 X。
 const overview=({into,back,first,second,third,x:store,extra})=>{
  const top=62, low=188, turn=126, left=Math.ceil(14+wide(show(into.from))), box=left+20, X=box+84, one=X+26, XB=one+66, two=XB+26, end3=two+66, name=show(back.from), BX=X+24, gap=Math.max(34,Math.ceil(wide(name)+14)), tail=BX+60+gap, far=Math.max(tail+62,XB+40);
  const bold={...middle,'font-weight':700}, note={...middle,'font-size':12,fill:MUTED};
  const gate=({nmos,pmos},bx,y)=>{
   const center=bx+30, same=nmos.id.slice(2)===pmos.id.slice(2)&&nmos.id.slice(2);
   return `<g data-gate="${esc(nmos.id+' '+pmos.id)}">`+rect(bx,y-16,60,32,{fill:'#fff',stroke:INK,'stroke-width':2.2,rx:3})+label(center,y+5,same?'TG '+same:'TG',bold)
    +wire(nmos.g,[center,y-16],[center,y-32])+label(center,y-38,show(nmos.g),middle)+`<circle${attrs({cx:center,cy:y+20.4,r:4.4,fill:'#fff',stroke:INK,'stroke-width':1.8})}/>`+wire(pmos.g,[center,y+24.8],[center,y+36])+label(center,y+50,show(pmos.g),middle)+'</g>';
  };
  // way=1 輸入在左、輸出在右；way=-1 相反。bx 是輸入那一邊。
  const inverter=(stage,bx,y,way)=>{
   const p=stage.pull.p.part, n=stage.pull.n.part;
   return `<g data-gate="${esc(p.id+' '+n.id)}"><path${attrs({d:`M${bx} ${y-16}V${y+16}L${bx+way*29} ${y}Z`,fill:'#fff',stroke:INK,'stroke-width':2.2,'stroke-linejoin':'round'})}/><circle${attrs({cx:bx+way*33.4,cy:y,r:4.4,fill:'#fff',stroke:INK,'stroke-width':1.8})}/>`+label(bx+way*17,y+32,`${p.id}・${n.id}`,note)+'</g>';
  };
  let art=label(left-6,top+5,show(into.from),{...end,'font-weight':700})+wire(into.from,[left,top],[box,top])+gate(into,box,top)
   +wire(store,[box+60,top],[one,top])+dot(X,top)+label(X,top-12,show(store),bold)+inverter(first,one,top,1)
   +wire(first.out,[one+37.8,top],[two,top])+dot(XB,top)+label(XB,top-12,show(first.out),bold)+inverter(third,two,top,1)+wire(third.out,[two+37.8,top],[end3,top])+label(end3+6,top+5,show(third.out),{'font-weight':700})
   +wire(first.out,[XB,top],[XB,turn],[far,turn],[far,low],[tail+37.8,low])+inverter(second,tail+37.8,low,-1)+wire(back.from,[tail,low],[BX+60,low])+label((tail+BX+60)/2,low-9,name,bold)+gate(back,BX,low)+wire(store,[BX,low],[X,low],[X,top]);
  // 對地的電容、電阻和電晶體寬度寫成文字，圖上就不必再拉線。
  const about=new Map();
  for(const part of extra)about.set(amount(part),[...(about.get(amount(part))??[]),show(part.p==='0'?part.n:part.p)]);
  const widths=kind=>[...new Set(circuit.parts.filter(part=>part.kind===kind).map(part=>withUnit(parseFloat(part.spice.w),'um')))].join('、');
  const notes=[...(about.size?['對地：'+[...about].map(([value,nets])=>`${nets.join('、')} ${/Ω/.test(value)||nets.length<2?'':'各 '}${value}`).join('；')]:[]),`寬度：NMOS ${widths('nmos')}，PMOS ${widths('pmos')}`];
  notes.forEach((text,i)=>{art+=label(12,low+80+i*18,text,{'font-size':12,fill:MUTED});});
  return {art,width:Math.ceil(Math.max(end3+18+wide(show(third.out)),far+12,...notes.map(text=>24+wide(text,12)))),height:low+80+notes.length*18-4};
 };
 if(gates){
  if(!loop)throw Error(`${circuit.title}：這種接法還畫不出閘級圖。`);
  const {art,width,height}=overview(loop);
  return {svg:sheet(width,height,alt??circuit.title+'的電路圖',art,shown?Math.min(shown,width*4/3):width),reasons,stages};
 }
 // 兩組並聯上下相接時中間留一小段，看得出是兩組串聯。
 const space=(list,index)=>list[index].parallel&&list[index+1]?.parallel?1/3:0;
 const size=tree=>{
  if(tree.part)return [1,1];
  const parts=(tree.series??tree.parallel).map(size), sum=i=>parts.reduce((total,item)=>total+item[i],0), max=i=>Math.max(...parts.map(item=>item[i]));
  return tree.series?[max(0),sum(1)+tree.series.reduce((total,_,index)=>total+space(tree.series,index),0)]:[sum(0),max(1)];
 };
 // 畫一棵樹，上端 top、下端 bottom；cx 是中央導線的位置。
 function draw(tree,cx,y,top,bottom,gate){
  const [w,h]=size(tree);
  if(tree.part)return transistor(tree.part,cx,y+H/2,top,bottom,gate);
  if(tree.series){
   let at=y,net=top,body='';
   tree.series.forEach((child,index)=>{
    const next=index===tree.series.length-1?bottom:shared(child,tree.series[index+1],net);
    body+=draw(child,cx,at,net,next,true);at+=size(child)[1]*H;
    if(space(tree.series,index)){body+=wire(next,[cx,at],[cx,at+space(tree.series,index)*H]);at+=space(tree.series,index)*H;}
    net=next;
   });
   return body;
  }
  let x=cx-w*W/2,body='';const centers=[];
  // 並聯的支路照元件在定義裡的先後，由左排到右。
  for(const child of [...tree.parallel].sort((a,b)=>place(a)-place(b))){
   const [cw,ch]=size(child), center=x+cw*W/2;centers.push(center);
   body+=draw(child,center,y,top,bottom,true)+(ch<h?wire(bottom,[center,y+ch*H],[center,y+h*H]):'');x+=cw*W;
  }
  const span=[Math.min(cx,centers[0]),Math.max(cx,centers.at(-1))];
  return body+wire(top,[span[0],y],[span[1],y])+wire(bottom,[span[0],y+h*H],[span[1],y+h*H])+dot(cx,y)+dot(cx,y+h*H);
 }
 const leaves=tree=>tree.part?[tree.part]:(tree.series??tree.parallel).flatMap(leaves), nets=tree=>tree.part?[tree.part.d,tree.part.s]:(tree.series??tree.parallel).flatMap(nets);
 const place=tree=>Math.min(...leaves(tree).map(part=>circuit.parts.indexOf(part)));
 const shared=(a,b,before)=>nets(a).find(net=>net!==before&&nets(b).includes(net));
 let body='',x=0,height=0,widest=0,base0=0;
 // 平台頁先放閘級圖看整圈回授，下面再畫每顆電晶體，接腳可以改。
 if(title){body+=label(12,20,title,{'font-weight':700});base0=height=22;}
 if(loop){const {art,...area}=overview(loop);body+=art;widest=area.width;base0=height=area.height+8;}
 const attached=new Set(), grounded=net=>logic||widthUnit?[]:circuit.parts.filter(part=>part.kind==='cap'&&!attached.has(part)&&(part.p===net&&part.n==='0'||part.n===net&&part.p==='0'));
 // 從 (ox,from) 往下畫一顆接地電容。
 const hang=(part,net,ox,from)=>{
  attached.add(part);
  const a=part.p===net?'p':'n', cap=from+34;
  pin(part,a,ox,from+12);pin(part,a==='p'?'n':'p',ox,cap+22);
  return `<g data-part="${esc(part.id)}">`+dot(ox,from)+wire(net,[ox,from],[ox,cap])+line([[ox-12,cap],[ox+12,cap]],{'stroke-width':3})+line([[ox-12,cap+7],[ox+12,cap+7]],{'stroke-width':3})
   +wire('0',[ox,cap+7],[ox,cap+28])+ground(ox,cap+28)+label(ox+16,cap-4,called(part),{'font-weight':700})+label(ox+16,cap+12,amount(part),{'font-size':SMALL,fill:MUTED})+'</g>';
 };
 for(const stage of stages){
  const [pw,ph]=size(stage.pull.p),[nw,nh]=size(stage.pull.n), w=Math.max(pw,nw), caps=grounded(stage.out), step=spread(caps);
  tight=logic?w>2:large&&w>1;
  const own=[...leaves(stage.pull.p),...leaves(stage.pull.n)], single=stage.pull.p.part&&stage.pull.n.part&&stage.pull.p.part.g===stage.pull.n.part.g;
  // 翻面的那顆左邊是字、右邊是閘極，和左鄰之間只要放得下兩邊的字。
  const upright=own.filter(part=>!flipped.includes(part)), left=Math.max(...upright.map(leftOf)), facing=upright.length<own.length?Math.ceil(Math.max(...leaves(stage.pull.p).filter(part=>upright.includes(part)).map(rightOf))+Math.max(...flipped.map(rightOf))+(flipped.some(lengthy)?14:6)):0;
  W=w>1?Math.max(tight?100:128,Math.ceil(left+Math.max(...upright.map(part=>tight&&!large?8+Math.max(28,wide(part.id)):rightOf(part)))+6),facing):128;
  const edge=Math.max(heads?0:tight?14:28,Math.ceil(left+(single?16:0)+4-W/2));
  if(x&&!heads&&(back||x+edge+w*W+(w>1?8:24)+caps.length*step+44>row)){x=0;base0=height;}
  const cx=x+edge+w*W/2, top=base0+34+(heads?26:0), mid=top+ph*H, out=mid+14, low=out+14+nh*H;
  if(heads?.[stage.out])body+=label(cx,base0+18,heads[stage.out],{...middle,'font-weight':700,'font-size':15});
  body+=port(stage.high,cx,top)+line([[cx-26,top],[cx+26,top]],{'stroke-width':3,'data-net':stage.high})+label(cx,top-9,show(stage.high),middle)
   +draw(stage.pull.p,cx,top,stage.high,stage.out,!single)+wire(stage.out,[cx,mid],[cx,out+14])+draw(stage.pull.n,cx,out+14,stage.out,'0',!single)+wire('0',[cx,low],[cx,low+8])+ground(cx,low+8)+(logic?label(cx,low+36,'GND',middle):'');
  if(single){
   const gx=cx-48, upper=top+H/2, lower=out+14+H/2, g=stage.pull.p.part.g;
   body+=wire(g,[gx,upper],[gx,lower])+wire(g,[gx-16,out],[gx,out])+dot(gx,out)+label(gx-21,out+5,named(g),{...end,'font-weight':700});
  }
  // 接在輸出和地之間的電容畫在輸出線上。
  // large 的圖要放得進手機：電容緊跟在旁邊那顆電晶體的字後面，不空出整欄。
  const beside=stage.pull.n.part??stage.pull.n.series?.[0].part, close=large&&beside;
  let ox=close?cx+rightOf(beside)-(heads?16:10):cx+w*W/2+(w>1?8:24), reach=0;
  body+=wire(stage.out,[cx,out],[heads?ox+30+(caps.length-1)*step+24:ox+caps.length*step+6,out])+dot(cx,out);
  for(const part of caps){
   ox+=30;body+=hang(part,stage.out,ox,out);reach=Math.max(reach,ox+step-12);ox+=heads?18:step-30;
  }
  if(stage===back?.to){
   // 從輸出往右、往上，接回前一級那顆 PMOS 的閘極。
   const side=widest-8, green={stroke:COLORS.green,'stroke-width':2.6,'data-net':stage.out,'data-feedback':back.part.id};
   body+=line([[ox+6,out],[side,out],[side,turn.y],[turn.x-13,turn.y]],green)+dot(ox+6,out,{fill:COLORS.green})+label(ox+12,out-9,named(stage.out),{'font-weight':700});
  }else body+=heads?label(ox+6,out-8,named(stage.out),{...end,'font-weight':700}):label(ox+12,out+5,named(stage.out),{'font-weight':700});
  // 下拉串聯中間的節點：標出名稱；有接地電容就接在那個節點上。
  let node=out+14, before=stage.out;
  (stage.pull.n.series??[]).forEach((child,index,list)=>{
   node+=size(child)[1]*H;
   if(index===list.length-1)return;
   node+=space(list,index)*H;
   const net=shared(child,list[index+1],before), side=close?cx+(w-1)*W/2+Math.max(...upright.map(rightOf))-10:cx+w*W/2+(w>1?8:24), held=grounded(net), gap=spread(held);
   before=net;
   if(!logic)body+=label(cx-7,node-6,show(net),{...end,'font-size':SMALL,fill:MUTED});
   if(held.length)body+=wire(net,[cx,node],[side+30+(held.length-1)*gap,node])+dot(cx,node)+held.map((part,i)=>hang(part,net,side+30+i*gap,node)).join('');
   if(close){if(held.length)reach=Math.max(reach,side+18+held.length*gap);}else ox=Math.max(ox,side+held.length*gap);
  });
  x=close?Math.ceil(Math.max(reach,ox+(heads?6:18+wide(named(stage.out))),cx+(w-1)*W/2+Math.max(back?48:0,...upright.map(rightOf))))+(back?18:heads?2:6):ox+Math.max(44,Math.ceil(18+wide(named(stage.out))));widest=Math.max(widest,x);height=Math.max(height,low+(logic?46:30));
 }
 // 電阻電容線：主線由左到右，對地電容往下，接到別條線的電容往上。
 const nodes=chain(circuit);
 if(nodes){
  const lead=nodes[0].from, trunk=nodes.some(item=>item.up.length)?104:52;
  let at=Math.ceil(14+wide(show(lead))), low=trunk+20, part='';
  part+=port(lead,at,trunk)+label(at-6,trunk+5,show(lead),{...end,'font-weight':700});
  nodes.forEach(({net,from,part:res,down,up},index)=>{
   const last=index===nodes.length-1, box=at+Math.max(34,Math.ceil(wide(res.id)/2)), stop=box+44, node=stop+Math.max(44,Math.ceil(wide(amount(res),12)-30)), gap=spread([...down,...up]), tail=node+Math.max(0,Math.max(down.length,up.length)-1)*gap+(last?Math.max(54,gap-18):gap-20);
   attached.add(res);
   part+=`<g data-part="${esc(res.id)}">`+wire(from,[at,trunk],[box,trunk])+rect(box,trunk-8,44,16,{fill:'#fff',stroke:INK,'stroke-width':2.2})+label(box+4,trunk-34,res.id,{'font-weight':700})+label(box+4,trunk-18,amount(res),{'font-size':12,fill:MUTED})+'</g>'+wire(net,[stop,trunk],[tail,trunk]);
   pin(res,res.p===from?'p':'n',box-12,trunk);pin(res,res.p===from?'n':'p',stop+12,trunk);
   down.forEach((cap,i)=>{part+=hang(cap,net,node+i*gap,trunk);low=Math.max(low,trunk+82);});
   up.forEach((cap,i)=>{
    const ox=node+i*gap, near=cap.p===net?'p':'n', far=near==='p'?'n':'p', plate=trunk-34;
    attached.add(cap);pin(cap,near,ox,trunk-12);pin(cap,far,ox,plate-22);
    part+=`<g data-part="${esc(cap.id)}">`+dot(ox,trunk)+wire(net,[ox,trunk],[ox,plate])+line([[ox-12,plate],[ox+12,plate]],{'stroke-width':3})+line([[ox-12,plate-7],[ox+12,plate-7]],{'stroke-width':3})+port(cap[far],ox,plate-38)+wire(cap[far],[ox,plate-7],[ox,plate-38])
     +label(ox,plate-46,show(cap[far]),{...middle,'font-weight':700})+label(ox+16,plate-7,cap.id,{'font-weight':700})+label(ox+16,plate+9,amount(cap),{'font-size':12,fill:MUTED})+'</g>';
   });
   if(last)part+=label(tail+6,trunk+5,show(net),{'font-weight':700});
   else part+=label(node-8,trunk+18,show(net),{...end,'font-size':12,fill:MUTED});
   at=tail;
   if(last)widest=Math.ceil(tail+18+wide(show(net)));
  });
  body+=part;height=low;
 }
 // 傳輸電晶體橫著畫：輸入在左、輸出在右，NMOS 的閘極朝上、PMOS 的閘極朝下。
 const through=passes(circuit,{stages,loose});
 if(through){
  const edge=Math.ceil(16+Math.max(...through.map(item=>wide(show(item.from))))), bus=edge+18, enter=bus+22, center=enter+44, right=Math.ceil(28+Math.max(...through.flatMap(item=>[item.nmos,item.pmos]).filter(Boolean).flatMap(part=>[wide(part.id),wide(sized(part),12)])));
  const leave=center+Math.max(56,right+10), join=leave+22, base=height?height+16:8;
  const across=(part,from,to,y,x0,x1)=>{
   const up=part.kind==='nmos'?-1:1, a=part.d===from?'d':'s', b=a==='d'?'s':'d', bar=y+up*18, gate=y+up*25, tip=y+up*(up<0?40:44);
   pin(part,a,center-34,y);pin(part,b,center+34,y);pin(part,'g',center,tip);
   return `<g data-part="${esc(part.id)}">`+wire(from,[x0,y],[center-18,y],[center-18,bar])+wire(to,[center+18,bar],[center+18,y],[x1,y])+line([[center-22,bar],[center+22,bar]],{'stroke-width':3.4,'data-channel':part.id})+line([[center-15,gate],[center+15,gate]],{'stroke-width':2.6})
    +(up>0?`<circle${attrs({cx:center,cy:y+30,r:4.4,fill:'#fff',stroke:INK,'stroke-width':1.8})}/>`:'')+wire(part.g,[center,up>0?y+35:gate],[center,tip])
    +`<path class="flow" data-flow="${esc(part.id)}" data-upper="${a}"${attrs({d:`M${x0+2} ${y}H${center-18}V${bar-up*6}H${center+18}V${y}H${x1-2}`,fill:'none',stroke:'none'})}/>`
    +label(center-22,tip+(up<0?8:2),show(part.g),{...end})+label(center+28,y+(up<0?-22:20),part.id,{'font-weight':700})+label(center+28,y+(up<0?-7:35),sized(part),{'font-size':12,fill:MUTED})+'</g>';
  };
  let y=base, part='';
  for(const item of through){
   const both=item.nmos&&item.pmos;
   item.top=y;item.mid=y+(both?78:item.nmos?52:26);
   if(both){
    const a=item.mid-26, b=item.mid+26;
    part+=across(item.nmos,item.from,item.to,a,enter,leave)+across(item.pmos,item.from,item.to,b,enter,leave)+wire(item.from,[enter,a],[enter,b])+wire(item.to,[leave,a],[leave,b])+dot(enter,item.mid)+dot(leave,item.mid)+wire(item.from,[bus,item.mid],[enter,item.mid])+wire(item.to,[leave,item.mid],[join,item.mid]);
   }else part+=across(item.nmos??item.pmos,item.from,item.to,item.mid,bus,join);
   y=item.mid+(both?76:item.nmos?30:54);
   if(through[through.indexOf(item)+1]?.to!==item.to)y=Math.max(y,item.mid+(grounded(item.to).length?78:0));
  }
  const bundle=(key,x)=>[...new Set(through.map(item=>item[key]))].map(net=>{const mids=through.filter(item=>item[key]===net).map(item=>item.mid), mid=(mids[0]+mids.at(-1))/2;if(mids.length>1)part+=wire(net,[x,mids[0]],[x,mids.at(-1)])+dot(x,mid);return [net,mid];});
  for(const [net,mid] of bundle('from',bus))part+=port(net,edge,mid)+wire(net,[edge,mid],[bus,mid])+label(edge-5,mid+5,show(net),{...end,'font-weight':700});
  for(const [net,mid] of bundle('to',join)){
   const caps=grounded(net), step=spread(caps), stop=join+(caps.length?30+caps.length*step-20:30);
   part+=wire(net,[join,mid],[stop,mid])+label(stop+6,mid+5,show(net),{'font-weight':700});
   caps.forEach((cap,i)=>{part+=hang(cap,net,join+30+i*step,mid);});
   widest=Math.max(widest,Math.ceil(stop+18+wide(show(net))));y=Math.max(y,mid+(caps.length?78:0));
  }
  body+=part;height=Math.ceil(y)+4;
 }
 // 其餘元件：一排四個，每個接腳旁寫出接到哪條線。
 const rest=[...(through?[]:loose),...circuit.parts.filter(part=>!logic&&!(widthUnit&&part.kind==='cap')&&!part.kind.endsWith('mos')&&!attached.has(part))];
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
 const width=Math.max(widest,rest.length?Math.min(rest.length,columns)*pitch+14:0,title?Math.ceil(24+wide(title)):300);
 height=rest.length?base+Math.ceil(rest.length/columns)*138+4:Math.max(height,60);
 return {svg:sheet(width,height,alt??circuit.title+'的電路圖',body+pins.join(''),shown?Math.min(shown,width*4/3):width),reasons,stages,wires,pins:pinned,ports};
}
