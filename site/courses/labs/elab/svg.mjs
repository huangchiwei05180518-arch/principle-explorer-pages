// 圖面共用的小工具與配色。所有輸出都是純 SVG 字串，瀏覽器和 Node 產生的內容相同。
export const esc=value=>String(value).replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[char]);
export const INK='#234f48', PAPER='#f7fcf9', MUTED='#5c6f6a';
const num=value=>String(Math.round(value*100)/100);
export const attrs=options=>Object.entries(options).filter(([,value])=>value!==undefined&&value!==null).map(([key,value])=>` ${key}="${typeof value==='number'?num(value):esc(value)}"`).join('');
export const label=(x,y,value,options={})=>`<text${attrs({x,y,fill:INK,...options})}>${esc(value)}</text>`;
export const line=(points,options={})=>`<path${attrs({d:'M'+points.map(point=>point.map(num).join(' ')).join('L'),fill:'none',stroke:INK,'stroke-width':2.2,'stroke-linejoin':'round',...options})}/>`;
export const rect=(x,y,width,height,options={})=>`<rect${attrs({x,y,width,height,...options})}/>`;
export const dot=(x,y,options={})=>`<circle${attrs({cx:x,cy:y,r:3.6,fill:INK,...options})}/>`;
export const sheet=(width,height,alt,body)=>`<svg viewBox="0 0 ${num(width)} ${num(height)}" width="${num(width)}" height="${num(height)}" role="img" aria-label="${esc(alt)}" font-family="system-ui,'Noto Sans TC',sans-serif" font-size="14" style="display:block;max-width:100%;height:auto">${rect(0,0,width,height,{fill:PAPER,rx:6})}${body}</svg>`;
