import {twoFrameProject} from './timing-frames-project.mjs?v=1';
import {escape as esc} from '../../../vlsi-test/circuit-editor/schematic.mjs';
const opt=(v,label)=>'<option value="'+esc(v)+'">'+esc(label)+'</option>';
export function timingFrameUI({getProject,download,initial}){
 let settings={feed:'',capture:'',observe:'',enable:'',level0:0,level1:1,fault:'',...initial}, trace=null,error='';
 const levels=()=>[0,1].map(n=>opt(String(n),String(n))).join('');
 const preset=()=>{const p=getProject(),ins=p.nodes.filter(n=>n.type==='INPUT'),outputs=p.nodes.filter(n=>n.type==='OUTPUT'),inputIds=ins.map(n=>n.id),netIds=p.nodes.map(n=>n.id);
  if(!inputIds.includes(settings.feed))settings.feed=inputIds[0]??'';
  if(!inputIds.includes(settings.enable)||settings.enable===settings.feed)settings.enable=inputIds.find(n=>n!==settings.feed)??'';
  if(!netIds.includes(settings.capture))settings.capture=outputs[0]?.id??'';
  if(!netIds.includes(settings.observe))settings.observe=outputs[0]?.id??'';
  if(settings.fault&&!netIds.includes(settings.fault.split(':')[0]))settings.fault='';
  return {ins,list:p.nodes};
 };
 function render(){
  const {ins,list}=preset(),opts=ns=>ns.map(n=>opt(n.id,n.name)).join('');
  const select=(key,title,options)=>'<label>'+title+' <select data-timeframe="'+key+'">'+options+'</select></label>';
  const table=trace?'<p role="status">'+(trace[1].observed?'第二拍觀測到已知的正常／故障差異。':'第二拍未觀測到已知的正常／故障差異。')+'</p>'+
   '<style>#scan .timeframe-table{table-layout:fixed}#scan .timeframe-table :is(th,td){white-space:normal;padding:.38rem .22rem;text-align:center}</style><div class="scroll"><table class="timeframe-table" aria-label="兩拍觀測"><caption>正常／故障並列；第一拍末才寫入 Q。</caption><thead><tr><th scope="col">拍次</th><th scope="col">輸入</th><th scope="col">拍前 Q</th><th scope="col">觀測 Y</th><th scope="col">寫入 Q</th></tr></thead><tbody>'+
   trace.map(t=>'<tr><th scope="row">t = '+t.frame+'</th><td>'+t.b+'</td><td>'+t.good.q+'／'+t.faulty.q+'</td><td>'+t.good.y+'／'+t.faulty.y+'</td><td>'+(t.frame?'—':t.good.d+'／'+t.faulty.d)+'</td></tr>').join('')+
   '</tbody></table></div><button type="button" data-cmd="timeframe-export">匯出兩拍結果 JSON</button>':'';
  return '<p>用目前電路模擬一顆理想暫存器：D 選擷取網線，Q 接回一個輸入，另選一個輸入在兩拍切換。其他輸入沿用目前設定。不算路徑延遲。</p>'+
   '<div class="bar">'+select('capture','D 擷取來源',opts(list))+select('feed','Q 接回輸入',opts(ins))+select('observe','觀測 Y',opts(list))+
   select('enable','切換輸入',opts(ins))+select('level0','t₀ 設為',levels())+select('level1','t₁ 設為',levels())+
   select('fault','固定故障',opt('','無')+list.flatMap(n=>[0,1].map(v=>opt(n.id+':'+v,n.name+' = '+v))).join(''))+
   '<button type="button" data-cmd="timeframe-run">執行兩拍</button></div>'+(error?'<p class="error" role="alert">'+esc(error)+'</p>':'')+table;
 }
 return {render,sync(root){root.querySelectorAll('[data-timeframe]').forEach(n=>n.value=String(settings[n.dataset.timeframe]));},
  set(key,value){if(Object.hasOwn(settings,key))settings[key]=key==='level0'||key==='level1'?Number(value):value;trace=null;error='';},
  reset(preset){settings={...preset};trace=null;error='';},
  invalidate(){trace=null;error='';},
  run(){trace=null;error='';try{
   const [site,b]=settings.fault.split(':');trace=twoFrameProject(getProject(),{...settings,fault:site?{site,bit:Number(b)}:null});
  }catch(e){error=e.message;}},
  save(){if(trace)download('timing-two-frames.json',JSON.stringify({settings,trace},null,2),'application/json');}
 };
}
