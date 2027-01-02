// 圖面共用的小工具與配色。所有輸出都是純 SVG 字串，瀏覽器和 Node 產生的內容相同。
export const esc=value=>String(value).replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[char]);
export const INK='#234f48', PAPER='#f7fcf9', MUTED='#5c6f6a';
const num=value=>String(Math.round(value*100)/100);
export const attrs=options=>Object.entries(options).filter(([,value])=>value!==undefined&&value!==null).map(([key,value])=>` ${key}="${typeof value==='number'?num(value):esc(value)}"`).join('');
export const label=(x,y,value,options={})=>`<text${attrs({x,y,fill:INK,...options})}>${esc(value)}</text>`;
export const line=(points,options={})=>`<path${attrs({d:'M'+points.map(point=>point.map(num).join(' ')).join('L'),fill:'none',stroke:INK,'stroke-width':2.2,'stroke-linejoin':'round',...options})}/>`;
export const rect=(x,y,width,height,options={})=>`<rect${attrs({x,y,width,height,...options})}/>`;
export const dot=(x,y,options={})=>`<circle${attrs({cx:x,cy:y,r:3.6,fill:INK,...options})}/>`;
// 估計一段字有多寬，用來留間距。
export const wide=(text,size=14)=>[...String(text)].reduce((sum,char)=>sum+(char>'\u2e7f'?1:char===' '||char==='.'?.3:.66),0)*size;
// 波形減點：拿掉的每一點，離留下的折線都在 limit 以內。量的是到線段的距離，垂直邊緣上的突波才不會被當成在同一條直線上而漏掉。
export function thin(points,limit=.05){
 const keep=new Uint8Array(points.length), stack=[[0,points.length-1]];
 keep[0]=keep[points.length-1]=1;
 while(stack.length){
  const [from,to]=stack.pop(), [x,y]=points[from], dx=points[to][0]-x, dy=points[to][1]-y, size=dx*dx+dy*dy||1;
  let worst=limit*limit, at=0;
  for(let i=from+1;i<to;i++){
   const px=points[i][0]-x, py=points[i][1]-y, along=Math.min(1,Math.max(0,(px*dx+py*dy)/size)), far=(px-along*dx)**2+(py-along*dy)**2;
   if(far>worst){worst=far;at=i;}
  }
  if(at){keep[at]=1;stack.push([from,at],[at,to]);}
 }
 return points.filter((_,i)=>keep[i]);
}
// shown 是畫面上的寬度（px）；座標仍照 width，所以字會跟著等比放大。
export const sheet=(width,height,alt,body,shown=width)=>`<svg viewBox="0 0 ${num(width)} ${num(height)}" width="${num(shown)}" height="${num(height*shown/width)}" role="img" aria-label="${esc(alt)}" font-family="system-ui,'Noto Sans TC',sans-serif" font-size="14" style="display:block;max-width:100%;height:auto${shown===width?'':';margin-inline:auto'}">${rect(0,0,width,height,{fill:PAPER,rx:6})}${body}</svg>`;
