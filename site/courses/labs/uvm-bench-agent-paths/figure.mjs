import {state} from './model.mjs';
export function diagram(view){
 const s=state(view), grouped=s.view==='agent';
 const title=grouped?'UVM 1.2 圖 11 · 可重用的介面代理':'UVM 1.2 圖 10 · 簡化的交易層級測試平台';
 const ink='#284d45';
 const text=(x,y,t,attrs='')=>`<text x="${x}" y="${y}" ${attrs}>${t}</text>`;
 const rect=(x,y,w,h,fill,dash='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${fill}" stroke="${ink}" stroke-width="1.9" ${dash?'stroke-dasharray="6 5"':''}/>`;
 const line=(d,arrow=false,dash=false)=>`<path d="${d}" ${arrow?'marker-end="url(#head)"':''} ${dash?'stroke-dasharray="6 5"':''} fill="none" stroke="${ink}" stroke-width="2"/>`;
 const circle=(x,y)=>`<circle cx="${x}" cy="${y}" r="6" fill="#fffefa" stroke="${ink}" stroke-width="2"/>`;
 const box=(x,y,w,h,title,subtitle,fill)=>rect(x,y,w,h,fill)+text(x+w/2,y+28,title,'font-weight="700" text-anchor="middle"')+text(x+w/2,y+48,subtitle,'font-size="16" text-anchor="middle"');
 const group=(id,markup)=>{const p=s.paths.find(e=>e.id===id);return `<g data-edge="${id}" data-from="${p.from}" data-to="${p.to}"><title>${p.label}</title>${markup}</g>`;};
 let out=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 580" role="img" aria-labelledby="title desc" font-family="system-ui,sans-serif" font-size="21" fill="${ink}"><title id="title">${title}</title><desc id="desc">Sequencer 提供交易給 Driver。Driver 與 Monitor 的 vi 接在相同 DUT 介面上，Driver 驅動，Monitor 觀察並把交易分送給分析端。${grouped?'Agent 中有 Config 與內部 Analysis，另有一條監看分析路徑通往 Agent 外。':''}</desc><defs><marker id="head" markerWidth="9" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L8 4L0 8Z" fill="${ink}"/></marker></defs><rect width="800" height="580" fill="#fffefa"/>`;
 out+=text(24,32,title,'font-weight="700"');
 if(grouped)out+='<g data-boundary="agent">'+rect(85,113,639,305,'#f8fcf8')+text(98,138,'Agent','font-size="17" font-weight="700"')+'</g><g data-node="config">'+rect(117,148,134,45,'#fffefa',true)+text(135,177,'Config','font-size="17" font-weight="700"')+'</g>';
 const ay=grouped?206:151;
 const analysis=(x,y,tag)=>'<g data-analysis="'+tag+'">'+rect(x,y,133,46,'#fffefa',true)+text(x+67,y+28,'Analysis','text-anchor="middle" font-size="17"')+circle(x+66,y+54)+'</g>';
 out+=analysis(136,ay+4,'branch-1')+analysis(170,ay-6,'branch-2');
 if(grouped)out+=analysis(342,51,'external');
 out+='<g data-node="sequencer">'+box(514,177,175,65,'Sequencer','提供交易','#e6f1fa')+'</g><g data-node="driver">'+box(514,307,175,82,'Driver','把交易變成訊號','#ebf5f0')+'</g><g data-node="monitor">'+box(135,307,175,82,'Monitor','checking / coverage','#faeeee')+'</g><g data-node="dut">'+box(514,468,175,65,'DUT','相同的介面腳位','#edf0ef')+'</g>';
 out+=group('pull','<g data-terminal="seq_item_export" data-owner="sequencer">'+circle(601,250)+text(617,255,'seq_item_export','font-size="16"')+'</g>'+line('M601 257V287',true)+'<g data-terminal="seq_item_port" data-owner="driver"><rect x="594" y="290" width="14" height="15" fill="#fffefa" stroke="'+ink+'" stroke-width="2"/>'+text(617,304,'seq_item_port','font-size="16"')+'</g>');
 const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3" fill="${ink}"/>`;
 const vi=(x)=>rect(x-22,372,44,17,'#fffefa')+text(x,385,'vi','font-size="13" text-anchor="middle"');
 out+=vi(222)+vi(601);
 out+=group('drive',line('M566 389V468 M601 389V468 M636 389V468')+text(657,441,'Driver 驅動','font-size="15"'));
 out+=group('sample',line('M188 389V451H566 M222 389V437H601 M256 389V423H636')+dot(566,451)+dot(601,437)+dot(636,423)+text(86,441,'Monitor 觀察','font-size="15"'));
 out+=group('publish','<path d="M222 277l10 10-10 10-10-10Z" fill="#faefdc" stroke="'+ink+'" stroke-width="2"/>'+line('M222 277V274H202V'+(ay+64),true)+line('M222 277V267H236V'+(ay+54),true)+(grouped?'<g data-port="analysis">'+line('M222 273H408V113',true,true)+'</g>':''));
 return out+text(26,560,'細實線是共用訊號接線；箭頭標交易流向。架構重繪，不是模擬。','font-size="17"')+'</svg>';
}
