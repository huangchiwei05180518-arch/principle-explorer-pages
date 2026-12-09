const n=(id,x,y,layer)=>({id,x,y,layer});
export function layout(style){
 const full=style==='full-custom';if(!full&&style!=='standard-cell')throw Error('style');
 const nodes=full?[
 n('輸入暫存器 Q(A0)',137,100,'M1'),n('接點 M1',171,100,'M1'),n('接點 M2',171,100,'M2'),n('加法方塊 A0',205,130,'M2')
 ]:[
 n('輸入暫存器 Q',20,67,'M1'),n('列 1 出口',140,67,'M1'),n('列 1 接點',140,67,'M2'),n('直通上腳',140,92,'M2'),n('直通下腳',140,132,'M2'),n('列 2 接點',140,156,'M2'),n('列 2 入口',140,156,'M1'),n('加法元件 A0',210,156,'M1')
 ];
 const edges=nodes.slice(1).map((b,i)=>({from:nodes[i].id,to:b.id,kind:nodes[i].layer!==b.layer?'via':nodes[i].id==='直通上腳'?'feedthrough':b.layer}));
 const inputBeforeRegister=full?{from:{id:'PAD A0',x:20,y:100},to:{id:'輸入暫存器 D',x:56,y:100},layer:'M1'}:null;
 const rails=full?[]:[{y:49,net:'VDD'},{y:81,net:'GND'},{y:138,net:'VDD'},{y:172,net:'GND'}];
 const boxes=full?[{x:14,y:94,w:14,h:13,label:'',tx:14,ty:93},{x:201,y:110,w:139,h:60,label:'4 位元加法方塊',tx:218,ty:151},{x:194,y:48,w:84,h:38,label:'控制邏輯',tx:202,ty:71},{x:56,y:87,w:81,h:39,label:'輸入暫存器',tx:61,ty:120}]:
 [{x:15,y:52,w:105,h:24,label:'輸入暫存器',tx:29,ty:61},{x:158,y:52,w:105,h:24,label:'同列元件',tx:177,ty:69},{x:128,y:92,w:24,h:40,label:'直通元件',tx:155,ty:113},{x:15,y:143,w:89,h:24,label:'同列元件',tx:30,ty:158},{x:205,y:143,w:103,h:24,label:'加法元件 A0',tx:217,ty:155}];
 return {style,nodes,edges,rails,boxes,inputBeforeRegister,scope:'四位元加法器只追蹤 A0 一條訊號；方位與層別為教學模型，非實際製程、DRC、時序或面積估計。'};
}
export function layoutSvg(model){
 const map=new Map(model.nodes.map(p=>[p.id,p]));
 const t=(x,y,s)=>`<text x="${x}" y="${y}">${s}</text>`;
 const color={M1:'#264a71',M2:'#a14a26',feedthrough:'#a14a26'};
 const shape=model.edges.map(e=>{const a=map.get(e.from),b=map.get(e.to);
 return e.kind==='via'?`<rect x="${a.x-4}" y="${a.y-4}" width="8" height="8" fill="white" stroke="#242b32" stroke-width="2"/>`:
 `<path d="M${a.x} ${a.y} H${b.x} V${b.y}" fill="none" stroke="${color[e.kind]}" stroke-width="3"${e.kind==='M1'?' stroke-dasharray="5 3"':''}/>`;
 }).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 356 226" role="img" aria-label="A0 的抽象分層路徑"><rect width="356" height="226" fill="white"/><g font-size="14" font-family="system-ui,sans-serif" fill="#142e39">${t(10,20,model.style==='full-custom'?'全客製：經輸入暫存器後再換層':'標準元件：兩列與直通路徑')}${model.rails.map(r=>`<path d="M10 ${r.y}H310" stroke="#999"/>`+t(316,r.y+4,r.net)).join('')}${model.boxes.map(b=>`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="#edf4f8" stroke="#8394a0"/>`+t(b.tx,b.ty,b.label)).join('')}${shape}${model.inputBeforeRegister?`<path d="M${model.inputBeforeRegister.from.x} ${model.inputBeforeRegister.from.y} H${model.inputBeforeRegister.to.x}" stroke="#777" stroke-dasharray="4 3"/>`+t(13,80,'PAD A0')+t(57,102,'D')+t(121,102,'Q'):t(20,125,'訊號：Q → A0')}${t(12,202,'藍虛線 M1｜橘實線 M2｜方框：通孔')}${t(12,222,model.style==='full-custom'?'灰色短虛線：接合墊到 D。':'灰線是電源軌，不是 A0 訊號。')}</g></svg>`;
}