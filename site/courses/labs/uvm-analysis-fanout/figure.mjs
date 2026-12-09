import {demo} from './model.mjs';
export function diagram(state){
 const r=demo(state);
 const t=(x,y,s,attrs='')=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+s.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</text>';
 const p=(d,color,attrs='')=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="2" '+attrs+'/>';
 const ink='#234d45',muted='#788682',warn='#a13725';
 const rect=(x,y,w,h,fill='#f1f6f2',stroke=ink)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.7"/>';
 const c=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#fffdf8" stroke="'+ink+'" stroke-width="2"/>';
 let out='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 790 412" role="img" aria-label="UVM 1.2 圖 8：主路 producer、tlm_fifo、get_sp_consumer；從 consumer 的分析埠分送給訂閱者" font-family="system-ui,sans-serif" font-size="17" fill="'+ink+'"><title>UVM 1.2 Fig. 8 · Analysis Communication</title>'+
  '<defs><marker id="head" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="'+ink+'"/></marker></defs>'+
  '<rect width="790" height="412" fill="#fffdf8"/>'+
  t(23,30,'Analysis Communication','font-size="21" font-weight="bold"')+
  '<g data-node="producer">'+rect(22,287,151,63)+t(98,323,'producer','text-anchor="middle"')+'</g>'+
  '<g data-node="tlm_fifo">'+rect(292,287,142,63)+t(363,323,'tlm_fifo','text-anchor="middle"')+'</g>'+
  '<g data-node="get_sp_consumer">'+rect(557,287,211,63)+t(663,323,'get_sp_consumer','text-anchor="middle"')+'</g>'+
  '<g data-main="put" data-from="producer" data-to="tlm_fifo">'+p('M178 318H286',ink,'marker-end="url(#head)"')+c(178,318,5)+t(232,302,'put(t1)','text-anchor="middle"')+'</g>'+
  '<g data-main="get-call" data-from="get_sp_consumer" data-to="tlm_fifo">'+p('M551 307H440',ink,'stroke-dasharray="5 4" marker-end="url(#head)"')+c(551,307,5)+t(496,290,'get() 呼叫','text-anchor="middle" font-size="15"')+'</g>'+
  '<g data-main="get-transaction" data-from="tlm_fifo" data-to="get_sp_consumer">'+p('M440 331H551',ink,'marker-end="url(#head)"')+t(496,355,'取回 t1','text-anchor="middle" font-size="15"')+'</g>'+
  '<g data-node="analysis-port">'+p('M609 287V253',ink)+'<path d="M609 228l13 13-13 13-13-13Z" fill="#dfeddd" stroke="'+ink+'" stroke-width="2"/>'+
  t(638,244,'ap.write(t1)','font-weight="700"')+t(638,267,'ap # (my_trans)','font-size="14"')+'</g>';
 for(const branch of r.branches){
  const {observer,cov,type,state:s}=branch,y=observer==='sub2'?64:146,color=s==='connected'?ink:s==='rejected'?warn:muted;
  // The original two branches originate at the consumer's diamond, then terminate in distinct observers.
  out+='<g data-observer="'+observer+'" data-state="'+s+'" data-type="'+type+'" data-from="analysis-port">'+
   rect(234,y,222,61,s==='connected'?'#eef6ee':'#fffdf8',color)+
   t(253,y+25,observer+'（'+cov+'）','font-weight="700"')+
   t(253,y+48,s==='rejected'?'拒絕：'+type:s==='off'?'未接線':'analysis_export # (my_trans)','fill="'+color+'" font-size="14"')+
   (s==='off'?'':p('M'+(observer==='sub2'?609:596)+' '+(observer==='sub2'?228:241)+(observer==='sub2'?'V':'H577V')+(y+28)+'H'+(s==='connected'?460:487),color,s==='connected'?'marker-end="url(#head)"':'stroke-dasharray="5 4"'))+
   (s==='rejected'?p('M477 '+(y+22)+'l10 12m0 -12l-10 12',warn):'')+'</g>';
 }
 out+=t(24,389,'實線：交易方向　虛線 get()：呼叫方向','font-size="15"')+
  t(766,389,'教學模型，非 SystemVerilog 模擬','text-anchor="end" font-size="15"');
 return out+'</svg>';
}
