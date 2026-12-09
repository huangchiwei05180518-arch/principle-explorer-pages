import {stateOf,deviceGraph,poles,names,other} from './mux4ab-model.mjs';
const ink='#26463f', active='#994316';
const wire=(d,col=ink,w=2)=>`<path d="${d}" stroke="${col}" stroke-width="${w}" fill="none"/>`;
const txt=(x,y,s,attr='')=>`<text x="${x}" y="${y}" ${attr}>${s}</text>`;
const dot=(x,y,c=ink)=>`<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
export function drawMux4ab(which,config=null){
 const d=deviceGraph(which,config??{}), s=config?stateOf(config):null;
 const dims={w:550,h:428}, xs=[158,344],ys=[106,187,268,349], column=482;
 const map=new Map(d.parts.filter(p=>p.kind==='mos').map(p=>[p.id,p]));
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dims.w} ${dims.h}" width="550" height="428" role="img" aria-label="四個資料端各經兩段串聯開關到同一輸出 F" font-family="system-ui,sans-serif" fill="${ink}" font-size="19">
 <title>${which==='tg'?'(a) 兩段傳輸閘串聯':'(b) 兩顆 NMOS 串聯'}</title><desc>P1 控制 A 和 B，P2 控制 A 和 B̄，P3 控制 Ā 和 B，P4 控制 Ā 和 B̄。各有自己的中間節點，四列只在 F 接在一起。</desc>
 <rect width="550" height="428" rx="10" fill="#fafaf3"/>
 ${txt(16,27,which==='tg'?'(a) 傳輸閘版':'(b) NMOS 版','font-weight="700"')}
 ${wire(`M${column} 106V349 M${column} 227h41`)}${dot(column,227)}${txt(530,234,'F')}
 ${poles.map(({pin},i)=>{
  const y=ys[i], hi=s?.selected===pin, c=hi?active:ink;
  const activeText=hi?txt(493,y+3,'選中','font-size="13" fill="'+c+'"'):'';
  return `${hi?`<rect x="11" y="${y-37}" width="469" height="67" fill="#fff0d3" rx="8"/>`:''}
   ${txt(22,y+6,pin.toUpperCase()+(s?'＝'+s.data[i]:''),'font-size="16"')}
   ${wire(`M89 ${y}H${xs[0]-26} M${xs[0]+26} ${y}H${xs[1]-26} M${xs[1]+26} ${y}H${column}`,c,hi?3:2)}
   ${dot(column,y,c)}${activeText}${txt(238,y+20,'X'+(i+1),'font-size="13"')}${dot(250,y,c)}
   ${xs.map((x,j)=>{
    const n=map.get('m'+pin+'n'+(j+1)), p=map.get('m'+pin+'p'+(j+1));
    if(which==='tg'){
     if(n.d!==p.d||n.s!==p.s||other(n.g)!==p.g)throw Error('傳輸閘的並聯端點或控制不一致');
     return wire(`M${x-26} ${y-12} L${x+26} ${y+12} V${y-12} L${x-26} ${y+12} Z`,c)+
      wire(`M${x} ${y-12}v-11 M${x} ${y+12}v11`,c)+
      txt(x,y-26,names[n.g]+'（N）','text-anchor="middle" font-size="14"')+
      txt(x,y+40,names[p.g]+'（P）','text-anchor="middle" font-size="14"');
    }
    return wire(`M${x-26} ${y}h9v9h34v-9h9 M${x-17} ${y-7}h34 M${x} ${y-7}v-13`,c)+
     txt(x,y-25,names[n.g],'text-anchor="middle" font-size="16"');
   }).join('')}`;
 }).join('')}
 ${txt(16,413,which==='tg'?'N／P：同一段上的 NMOS 與 PMOS 控制端。':'每一段只有一顆 NMOS；選擇條件與 (a) 相同。','font-size="14"')}
 </svg>`;
}
