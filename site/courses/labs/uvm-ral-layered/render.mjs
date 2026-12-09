const width=790,height=646;
const box=(x,y,w,h,fill='#fff')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="#7d9c90"/>`;
const label=(x,y,s,k=15,w=450)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${k}" font-weight="${w}">${s}</text>`;
const leader=(d,dash=false)=>`<path d="${d}" fill="none" stroke="#286553" stroke-width="2"${dash?' stroke-dasharray="5 4"':''} marker-end="url(#layer-arrow)"/>`;
export function renderLayered(focus='all'){
 if(!['all','register','bus'].includes(focus))throw Error('Unknown path');
 const g=(id,s)=>`<g data-layer="${id}" opacity="${focus==='all'||focus===id?1:.28}">${s}</g>`;
 const up=g('register',box(20,16,750,217,'#eef6f0')+label(150,41,'上層 · 暫存器操作',16,700)
 +box(39,79,178,64)+label(128,104,'純暫存器序列',16,700)+label(128,128,'seq.start(reg_seqr)',14)
 +leader('M217 112H275')
 +box(275,69,225,83)+label(387,96,'暫存器模型',17,700)+label(387,121,'default_map',14)+label(387,141,'map 的 adapter = null',13)
 +leader('M500 112H554')+label(528,100,'uvm_reg_item',10)
 +box(554,69,190,83)+label(649,97,'暫存器 sequencer',16,700)+label(649,124,'reg_seqr',14)
 +label(649,190,'uvm_reg_item',14)+leader('M649 152V173')+leader('M649 197V246'));
 const bridge=box(440,247,305,77,'#d7ebdf')+label(592,269,'轉換序列 · bus adapter',16,700)+label(592,293,'從上層取 item，在下層送 bus item',13)+label(592,312,'在 bus sequencer 啟動',12);
 const down=g('bus',box(20,345,750,234,'#edf4f8')+label(148,372,'下層 · 匯流排交易',16,700)
 +leader('M615 324V386')+label(657,354,'bus item',13)
 +box(34,387,185,44)+label(126,414,'原生匯流排序列（選用）',14,650)+leader('M219 409H453')
 +box(453,386,279,46)+label(593,414,'匯流排 sequencer · 仲裁',16,700)
 +leader('M594 432V456')+box(495,456,197,40)+label(594,481,'driver',16,650)
 +leader('M594 496V600')+box(281,518,139,37)+label(350,542,'monitor',15,650)+leader('M594 572H350V555',true)+label(483,564,'觀察',12)
 +box(453,600,279,35,'#d6e7ef')+label(592,623,'DUT · 單一匯流排介面',16,700));
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="分層暫存器 sequencer 與匯流排序列器"><defs><marker id="layer-arrow" markerWidth="8" markerHeight="8" refX="7.5" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#286553"/></marker></defs><rect width="790" height="646" rx="12" fill="#f7faf8"/><g font-family="system-ui,sans-serif" fill="#193b31">${up}${down}${bridge}</g></svg>`;
}
