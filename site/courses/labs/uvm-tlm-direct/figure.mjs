import {definition} from './model.mjs';
const t=(x,y,s,a='')=>'<text x="'+x+'" y="'+y+'" '+a+'>'+s.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</text>';
export function diagram(settings={mode:'put',delay:false}){
 const d=definition(settings),g=settings.mode==='get', mode=g?'get':'put';
 const label='UVM 1.2 圖 '+(g?'5':'4')+'：直接 '+mode+'()';
 const line=g?'M476 137H327':'M327 137H476';
 const exportName=g?'get_export':'put_export';
 const portName=g?'get_port':'put_port';
 const xport=g?485:315, ximp=g?315:485;
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 295" role="img" aria-labelledby="title desc" font-family="system-ui,sans-serif" fill="#245247">'+
  '<title id="title">'+label+'</title><desc id="desc">左側是交易提供方、右側是交易接收方；直接方法呼叫不經 FIFO。資料從左往右，get 呼叫則從右往左。</desc>'+
  '<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L7 4L0 8Z" fill="#245247"/></marker></defs><rect width="800" height="295" rx="12" fill="#fffdf8"/>'+
  t(24,32,label,'font-size="23" font-weight="700"')+
  '<rect x="30" y="69" width="285" height="150" rx="9" fill="#f2f7f4" stroke="#245247" stroke-width="2"/><rect x="485" y="69" width="285" height="150" rx="9" fill="#f2f7f4" stroke="#245247" stroke-width="2"/>'+
  t(172,106,d.producer,'font-size="20" text-anchor="middle" font-weight="650"')+
  t(628,106,d.consumer,'font-size="20" text-anchor="middle" font-weight="650"')+
  t(g?628:172,156,portName+' · port','font-size="16" text-anchor="middle"')+
  t(g?172:628,156,exportName+' · imp','font-size="16" text-anchor="middle"')+
  t(g?172:628,185,'在此執行 '+d.method,'font-size="15" text-anchor="middle"')+
  t(g?628:172,185,'方法未返回，不往下一行','font-size="15" text-anchor="middle"')+
  '<rect data-terminal="port" x="'+(xport-5)+'" y="132" width="10" height="10" fill="#fffdf8" stroke="#245247" stroke-width="2"/><circle data-terminal="imp" cx="'+ximp+'" cy="137" r="5.5" fill="#245247"/>'+
  '<g stroke="#245247" stroke-width="2.2" fill="none"><path data-direction="call" data-from="'+d.call[0]+'" data-to="'+d.call[1]+'" d="'+line+'" stroke-dasharray="5 4" marker-end="url(#arrow)"/><path data-direction="transaction" data-from="'+d.data[0]+'" data-to="'+d.data[1]+'" d="M327 180H476" marker-end="url(#arrow)"/></g>'+
  t(400,126,d.method+' 呼叫','font-size="15" text-anchor="middle"')+
  t(400,169,g?'回傳交易':'帶交易送出','font-size="15" text-anchor="middle"')+
  t(24,253,'虛線：呼叫　實線：資料　□ port　● imp','font-size="15"')+
  t(24,278,settings.delay?'自編：提供方方法可等待；不是原圖量測。':'呼叫與方法實作是同一流程；不代表一定耗時。','font-size="14"')+
  t(777,278,'教學圖，未執行 SystemVerilog 模擬','font-size="14" text-anchor="end"')+'</svg>';
}
