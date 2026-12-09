import {links,inspect} from './model.mjs';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const txt=(x,y,s,attrs='')=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+esc(s)+'</text>';
const path=(d,s='',attrs='')=>'<path d="'+d+'" fill="none" stroke="'+(s||'#245247')+'" stroke-width="2.3" '+attrs+'/>';
const rect=(x,y,w,h,attrs='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="9" '+attrs+'/>';
const solid='#245247',muted='#85918d',focus='#a53e15';
const nodes=[['stim',40,130,87,'stim'],['producer.fifo',170,130,100,'fifo'],['conv',313,130,88,'conv'],['consumer.fifo',522,130,102,'fifo'],['drv',674,130,83,'drv']];
const edges=[
 [127,170,'port','export'],[270,313,'export','port'],
 [401,430,'port','port'],[430,490,'port','export'],
 [490,522,'export','export'],[624,674,'export','port']
];
const terminal=(x,y,k,c,side)=>k==='port'
 ?'<circle data-terminal="port" data-side="'+side+'" cx="'+x+'" cy="'+y+'" r="5.5" fill="#fffdf8" stroke="'+c+'" stroke-width="2"/>'
 :'<rect data-terminal="export" data-side="'+side+'" x="'+(x-5.3)+'" y="'+(y-5.3)+'" width="10.6" height="10.6" fill="'+c+'" stroke="#fffdf8" stroke-width="1"/>';
export function diagram({edge='',mismatch=false,methodCheck}={}){
 const e=inspect({edge,mismatch,methodCheck});
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 302" role="img" aria-labelledby="tlm-title tlm-desc" font-family="system-ui,sans-serif" font-size="17" fill="'+solid+'"><title id="tlm-title">UVM 1.2 圖 7：階層式 TLM 接線</title><desc id="tlm-desc">producer 內有 stim、fifo、conv；consumer 內有另一個 fifo 和 drv。A、B、D、F 是同層端點；C 是 port 到 port；E 是 export 到 export。交易資料從左往右。</desc><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="'+solid+'"/></marker></defs>';
 s+=rect(0,0,800,302,'fill="#fffdf8"');
 s+=txt(25,31,'Hierarchy in TLM','font-size="22" font-weight="700"');
 s+=rect(21,71,409,139,'fill="#f2f7f4" stroke="'+solid+'" stroke-width="2"')+txt(40,103,'producer','font-weight="700"');
 s+=rect(490,71,289,139,'fill="#f2f7f4" stroke="'+solid+'" stroke-width="2"')+txt(511,103,'consumer','font-weight="700"');
 for(const [id,x,y,w,label] of nodes)s+='<g data-node="'+id+'">'+rect(x,y,w,52,'fill="#fffdf8" stroke="'+solid+'" stroke-width="1.8"')+txt(x+w/2,y+32,label,'text-anchor="middle" font-weight="650"')+'</g>';
 for(const [i,[x1,x2,left,right]] of edges.entries()){
  const l=links[i], c=l.id===edge?focus:edge?muted:solid, reverse=l.method==='get()';
  const meta='data-link="'+l.id+'" data-from="'+l.from+'" data-to="'+l.to+'" data-kind="'+l.kind+'" data-method="'+l.method+'"';
  const call=reverse?'M'+(x2-7)+' 156H'+(x1+7):'M'+(x1+7)+' 156H'+(x2-7);
  s+='<g '+meta+'>'+path(call,c,reverse?'data-control="right-to-left" stroke-dasharray="3 2" marker-end="url(#arrow)"':'')
   +terminal(x1,156,left,c,'left')+terminal(x2,156,right,c,'right')
   +txt((x1+x2)/2,145,l.id,'text-anchor="middle" fill="'+c+'" font-size="16" font-weight="700"');
  if(reverse)s+=path('M'+(x1+7)+' 176H'+(x2-7),c,'data-return="left-to-right" marker-end="url(#arrow)"');
  s+='</g>';
 }
 s+=path('M53 229H754',solid,'marker-end="url(#arrow)"')+txt(399,222,'整體交易資料方向','text-anchor="middle" font-weight="650"');
 s+=terminal(28,254,'port',solid,'legend')+txt(42,259,'port','font-size="15"')+terminal(108,254,'export',solid,'legend')+txt(122,259,'export','font-size="15"');
 s+=txt(219,259,'B／F：虛線向左呼叫 get()；實線向右取回交易。','font-size="14"');
 s+=txt(779,285,'教學圖，未執行 SystemVerilog 模擬','text-anchor="end" font-size="13"');
 if(e)s+=txt(779,31,e.id+' · '+(e.requested?(e.compatible?'可連接：型別與方法皆相符':e.typeOK?'方法不足，不能連接':'型別不符，不能連接'):(e.compatible?'型別相符':'型別不符，不能連接')),'text-anchor="end" font-size="15" font-weight="650" fill="'+focus+'"');
 return s+'</svg>';
}
