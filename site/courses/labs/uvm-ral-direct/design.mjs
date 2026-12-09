export const model={nodes:[
 ['request',20,50,198,62,'暫存器序列','regA.write(47)（示意）'],
 ['regs',20,151,198,62,'暫存器模型','regA / regB'],
 ['map',20,250,198,72,'APB 位址映射','adapter ＋ sequencer 綁定'],
 ['native',474,50,184,62,'原生 APB 序列','直接產生 APB item'],
 ['seq',474,250,184,72,'APB sequencer','兩種序列在此仲裁'],
 ['driver',474,365,184,58,'APB driver','驅動匯流排'],
 ['dut',474,464,184,57,'DUT','接受匯流排讀寫'],
 ['monitor',20,464,198,57,'APB monitor','觀察匯流排（無回送）']
],edges:[
 ['request','regs','M119 112V150','呼叫模型',131,137],
 ['regs','map','M119 213V249','uvm_reg_item',131,237],
 ['map','seq','M218 285H473','轉成 APB item（可多筆）',235,273],
 ['native','seq','M566 112V249','APB item',580,180],
 ['seq','driver','M566 322V364','交給 driver',580,347],
 ['driver','dut','M566 423V463','匯流排訊號',580,449],
 ['dut','monitor','M473 493H219','監看匯流排，不回寫鏡像',244,481]
]};
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
export function render(){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="678" height="541" viewBox="0 0 678 541" role="img" aria-label="同一條 APB 上，原生序列與暫存器序列共用仲裁"><rect width="678" height="541" rx="18" fill="#f3faf6"/><defs><marker id="arrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0 0L9 4.5L0 9Z" fill="#2d6456"/></marker></defs><g font-family="sans-serif" fill="#183c35">'+
 '<text x="20" y="28" font-size="19" font-weight="bold">一個 APB 入口，兩種序列</text>'+
 model.nodes.map(([id,x,y,w,h,a,b])=>`<g data-node="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" stroke="#497c6a" stroke-width="1.5" fill="${id==='seq'?'#d4eddf':'#fff'}"/><text x="${x+12}" y="${y+25}" font-size="17" font-weight="bold">${escape(a)}</text><text x="${x+12}" y="${y+46}" font-size="14">${escape(b)}</text></g>`).join('')+
 model.edges.map(([a,b,d,label,x,y])=>`<g data-edge="${a}-to-${b}"><path d="${d}" stroke="#2d6456" stroke-width="2" fill="none" marker-end="url(#arrow)"${b==='monitor'?' stroke-dasharray="6 4"':''}/><text x="${x}" y="${y}" font-size="14">${escape(label)}</text></g>`).join('')+'</g></svg>';
}
