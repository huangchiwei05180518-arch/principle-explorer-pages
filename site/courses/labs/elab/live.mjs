// 電路圖上的即時互動：滑過導線讀電壓和電流，電流照方向流動。數字只來自 flow.mjs 和模擬結果。
import {amps,currentAlong,currentIn,pathOf,segments} from './flow.mjs';
import {interpolate} from './simulate.mjs';
import {esc} from './svg.mjs';

const SVG='http://www.w3.org/2000/svg', SEEN=1e-6, REACH=16;
const name=net=>net==='0'?'地':net;
const volts=value=>value.toFixed(3).replace(/^-(?=0\.000$)/,'')+' V';
const heading=([a,b],[c,d])=>Math.abs(c-a)>Math.abs(d-b)?(c>a?'往右':'往左'):d>b?'往下':'往上';
const gap=([x,y],[[a,b],[c,d]])=>{const size=(c-a)**2+(d-b)**2, k=size?Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/size)):0;return Math.hypot(x-a-k*(c-a),y-b-k*(d-b));};
const along=([a,b],[c,d],far)=>{const size=Math.hypot(c-a,d-b)||1;return [a+(c-a)*far/size,b+(d-b)*far/size];};

// 可以讀的東西：每一段導線，和每個元件的本體。
export function targets(drawing,circuit){
 const list=segments(drawing,circuit).map(segment=>({...segment,kind:'wire',line:[segment.from,segment.to]}));
 for(const part of circuit.parts){
  const at=pin=>drawing.pins.find(item=>item.part===part.id&&item.name===pin)?.at, [start,end]=pathOf(part), a=at(start), b=at(end), g=at('g');
  if(!a||!b)continue;
  let line=[along(a,b,10),along(b,a,10)];
  if(g){const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2], shift=along(mid,g,16).map((value,i)=>value-mid[i]);line=[along(mid,a,12),along(mid,b,12)].map(([x,y])=>[x+shift[0],y+shift[1]]);}
  list.push({kind:'part',part,from:a,to:b,line,nets:[part[start],part[end]]});
 }
 return list;
}
export const current=(wave,target,time)=>target.kind==='part'?currentIn(wave,target.part.id,time):currentAlong(wave,target,time);
export function reading(wave,target,time){
 const value=current(wave,target,time), still=value!==null&&Math.abs(value)<5e-8;
 if(target.kind==='part'){const [a,b]=target.nets.map(name);return {title:target.part.id,note:value===null?'沒有電流資料':still?'沒有電流':`${amps(value)}，${value>0?`${a} → ${b}`:`${b} → ${a}`}`};}
 return {title:`${name(target.net)}　${volts(interpolate(wave,`v(${target.net})`,time))}`,note:value===null?'這一段的電流分不出來':still?'這一段沒有電流':`這一段 ${amps(value)}，${value>0?heading(target.from,target.to):heading(target.to,target.from)}`};
}

export function liveLayer({host,bubble,spoken,button,calm,clock}){
 let list=[],flows=[],svg=null,wave=null,chosen=null,sticky=false,on=!calm.matches,frame=0,last=0,stop=-1;
 const same=(a,b)=>a&&b&&a.kind===b.kind&&a.net===b.net&&a.part?.id===b.part?.id&&String(a.line)===String(b.line);
 function draw(drawing,circuit){
  svg=host.querySelector('svg');list=targets(drawing,circuit);
  const layer=document.createElementNS(SVG,'g');layer.setAttribute('class','flows');
  flows=list.filter(target=>target.kind==='part'||target.terms?.length).map((target,index)=>{
   let path=target.part&&svg.querySelector(`[data-flow="${target.part.id}"]`), turn=1;
   // 電晶體已經有自己的路徑，由圖上方（或左方）那一端畫起；其餘的在這裡補。電容的兩片極板之間不畫線。
   if(path)turn=path.dataset.upper===pathOf(target.part)[0]?1:-1;
   else{
    path=document.createElementNS(SVG,'path');
    const [a,b]=[target.from,target.to].map(point=>point.join(' ')), plates=target.part?.kind==='cap'&&[.5,-.5].map((side,i)=>along(i?target.to:target.from,i?target.from:target.to,Math.hypot(target.to[0]-target.from[0],target.to[1]-target.from[1])/2-3.5).join(' '));
    path.setAttribute('d',plates?`M${a}L${plates[0]}M${plates[1]}L${b}`:`M${a}L${b}`);path.setAttribute('fill','none');path.setAttribute('class','flow');
    path.dataset.along=target.part?.id??target.net;layer.append(path);
   }
   return {target,path,turn,shift:0,speed:0,index};
  });
  svg.insertBefore(layer,svg.querySelector('.pin'));
  chosen=chosen&&(list.find(item=>same(item,chosen))??null);
 }
 function paint(next){
  wave=next;if(!wave)return hide();
  for(const flow of flows){
   const value=current(wave,flow.target,clock())??0, size=Math.abs(value);
   flow.speed=size<SEEN?0:Math.sign(value)*flow.turn*(14+46*Math.min(1,Math.sqrt(size/6e-4)));
   const {path}=flow;
   path.setAttribute('stroke',flow.speed?'#d99a00':'none');
   if(flow.speed){path.setAttribute('stroke-width',String(Math.min(6,1.5+4*Math.sqrt(size/6e-4))));path.setAttribute('stroke-dasharray','7 6');path.setAttribute('stroke-dashoffset',flow.shift.toFixed(2));}
  }
  show();wake();
 }
 // 沒有電流、分頁看不見或讀者按了停住，就不再排下一格。
 const moving=()=>on&&!document.hidden&&svg?.isConnected&&host.offsetParent!==null&&flows.some(flow=>flow.speed);
 function wake(){if(!frame&&moving()){last=performance.now();frame=requestAnimationFrame(step);}}
 function step(now){
  frame=0;const gone=Math.min(60,now-last)/1000;last=now;
  if(!moving())return;
  for(const flow of flows)if(flow.speed){flow.shift=(flow.shift-flow.speed*gone)%13;flow.path.setAttribute('stroke-dashoffset',flow.shift.toFixed(2));}
  frame=requestAnimationFrame(step);
 }
 function hide(){chosen=null;sticky=false;bubble.hidden=true;for(const old of host.querySelectorAll('.picked-wire'))old.remove();}
 function show(){
  if(!chosen||!wave||!svg)return;
  const {title,note}=reading(wave,chosen,clock());
  bubble.innerHTML=`<strong>${esc(title)}</strong><br>${esc(note)}`;bubble.hidden=false;
  let mark=host.querySelector('.picked-wire');
  if(!mark){mark=document.createElementNS(SVG,'path');mark.setAttribute('class','picked-wire');svg.querySelector('rect').after(mark);}
  mark.setAttribute('d','M'+chosen.line.map(point=>point.join(' ')).join('L'));
  // 讀數放在那一段的旁邊；右邊放不下就放左邊，上下也不超出面板。
  const frameBox=bubble.offsetParent.getBoundingClientRect(), matrix=svg.getScreenCTM(), at=new DOMPoint((chosen.line[0][0]+chosen.line[1][0])/2,(chosen.line[0][1]+chosen.line[1][1])/2).matrixTransform(matrix), x=at.x-frameBox.left, y=at.y-frameBox.top, {offsetWidth:w,offsetHeight:h}=bubble;
  bubble.style.left=Math.max(4,x+18+w<frameBox.width-4?x+18:x-18-w>4?x-18-w:frameBox.width-w-4)+'px';
  bubble.style.top=Math.max(4,Math.min(frameBox.height-h-4,y-h-10>4?y-h-10:y+14))+'px';
  return title+'，'+note;
 }
 function nearest(event){
  const scale=svg.getScreenCTM(), point=new DOMPoint(event.clientX,event.clientY).matrixTransform(scale.inverse()), reach=Math.max(REACH,REACH/scale.a);
  let best=null,least=reach;
  for(const item of list){const away=gap([point.x,point.y],item.line)-(item.kind==='part'?4:0);if(away<least){best=item;least=away;}}
  return best;
 }
 const point=(event,keep)=>{if(!svg||!wave||event.target.closest?.('.pin')&&host.classList.contains('editing'))return;const item=nearest(event);if(!item)return hide();if(!same(item,chosen))bubble.hidden=true;chosen=item;sticky=keep;show();};
 host.addEventListener('pointermove',event=>{if(event.pointerType==='mouse')point(event,false);});
 host.addEventListener('click',event=>point(event,true));
 host.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'&&!sticky)hide();});
 document.addEventListener('pointerdown',event=>{if(chosen&&!host.contains(event.target)&&!event.target.closest('.controls'))hide();});
 // 鍵盤：停在電路圖上，左右鍵逐一讀；同一條線上電流相同的段落只停一次。
 host.addEventListener('keydown',event=>{
  if(event.target!==host||!wave)return;
  if(event.key==='Escape')return hide();
  const way={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];if(!way)return;
  event.preventDefault();
  const seen=new Set(), stops=list.filter(item=>{const mark=item.kind==='part'?item.part.id:item.net+':'+(item.terms??[]).map(({part})=>part).sort().join();return !seen.has(mark)&&seen.add(mark);});
  stop=(stops.findIndex(item=>same(item,chosen))+way+stops.length+(chosen||way>0?0:1))%stops.length;
  chosen=stops[stop];sticky=true;spoken.textContent=show();
 });
 host.addEventListener('blur',()=>{if(!host.matches(':hover'))hide();});
 const label=()=>{button.textContent=on?'停住電流動畫':'播放電流動畫';};
 button.onclick=()=>{on=!on;label();wake();};label();
 document.addEventListener('visibilitychange',wake);
 return {draw,paint,hide,wake};
}
