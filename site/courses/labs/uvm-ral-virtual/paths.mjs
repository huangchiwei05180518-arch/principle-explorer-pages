export const pairs=[
 {register:'regA',request:'寫入 47',map:'mapY',sequencer:'Y bus sequencer',adapter:'Y adapter',driver:'Y driver',monitor:'Y monitor',bus:'Y bus'},
 {register:'regB',request:'讀取 value',map:'mapZ',sequencer:'Z bus sequencer',adapter:'Z adapter',driver:'Z driver',monitor:'Z monitor',bus:'Z bus'}
];
const rect=(x,y,w,h,f='#fff')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${f}" stroke="#70a08a"/>`;
const text=(s,x,y,k=15,b=400)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${k}" font-weight="${b}">${s}</text>`;
const arrow=(d,dash=false)=>`<path d="${d}" fill="none" stroke="#2d6456" stroke-width="2"${dash?' stroke-dasharray="5 3"':''} marker-end="url(#arrow)"/>`;
export function render(active="both"){
 if(!["both","Y","Z"].includes(active)) throw new Error("Invalid bus selection");
 const rows=pairs.map((p,i)=>{
   const x=27+377*i,m=x+162, side=x+45;
   return `<g data-path="${p.map}" opacity="${active==="both"||active===p.bus[0]?1:0.28}">`+[
   arrow(`M${m} 91V118`),
   rect(x,119,324,52),text(`${p.register}：${p.request}`,m,150,17,650),
   arrow(`M${m} 171V203`),text('uvm_reg_item',m+69,190,13),
   rect(x,204,324,55),text(`${p.map} · ${p.adapter}`,m,228,17,650),text(`綁定 ${p.sequencer}`,m,247,14),
   rect(x,296,324,192,'#e9f5ee'),text(`${p.bus} agent`,x+53,314,13,630),
   arrow(`M${m} 259V325`),text(`${p.bus} item(s)`,m+61,280,13),
   rect(m-70,326,153,39),text(p.sequencer,m+6,351,14,670),
   rect(x+11,332,49,28),text('原生',x+35,351,12),arrow(`M${x+60} 346H${m-71}`),
   arrow(`M${m+6} 365V389`),
   rect(m-102,390,204,37),text(p.driver,m,414),
   arrow(`M${m} 427V516`),text('驅動',m+29,465,13),
   rect(side-21,435,97,27),text(p.monitor,side+27,453,13),
   arrow(`M${m} 482H${side+27}V463`,true),
   ].join('')+'</g>';
 }).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="754" height="593" viewBox="0 0 754 593" role="img" aria-label="虛擬暫存器序列以 regA 和 regB 分別走 Y 與 Z 匯流排"><defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7.7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#2d6456"/></marker></defs><rect width="754" height="593" rx="13" fill="#f6faf7"/><g font-family="system-ui,sans-serif" fill="#183e34">${rect(27,22,701,69,'#dfefe6')}${text('虛擬暫存器序列 · seq.start(null)',377,49,20,700)}${text('序列呼叫暫存器模型，不把自己綁定在單一路匯流排序列器。',377,72,15)}${rows}${rect(27,517,701,44,'#d3ecdc')}${text('同一個 DUT，有 Y 與 Z 兩個匯流排介面',377,545,18,700)}${text('虛線為 monitor 觀察匯流排，不是 predictor 回寫。',377,582,13)}</g></svg>`;
}
