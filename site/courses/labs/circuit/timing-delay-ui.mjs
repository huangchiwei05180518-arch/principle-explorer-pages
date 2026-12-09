import {twoVectorDelay} from './timing-delay-project.mjs?v=1';
import {delaySettings} from './timing-delay-entry.mjs?v=1';
import {escape as esc} from '../../../vlsi-test/circuit-editor/schematic.mjs';
export function timingDelayUI({getProject,download,initial}){
 let data=null,err='',advanced=false,state={...delaySettings,a:'',b:'',site:'',observe:'',...initial};
 const ns=x=>String(x/1000);
 const opt=(v,label)=>'<option value="'+esc(v)+'">'+esc(label)+'</option>';
 const list=nodes=>nodes.map(n=>opt(n.id,n.name)).join('');
 function seed(){
  const p=getProject(),ins=p.nodes.filter(n=>n.type==='INPUT'),nets=p.nodes;
  if(!ins.some(n=>n.id===state.a))state.a=ins[0]?.id??'';
  if(!ins.some(n=>n.id===state.b)||state.a===state.b)state.b=ins.find(n=>n.id!==state.a)?.id??'';
  if(!nets.some(n=>n.id===state.site))state.site=state.a;
  if(!nets.some(n=>n.id===state.observe))state.observe=nets.find(n=>n.type==='OUTPUT')?.id??'';
  return {ins,nets};
 }
 function render(){
  const {ins,nets}=seed();
  const field=(key,t,html)=>'<label>'+t+' '+html+'</label>';
  const s=(key,t,n)=>field(key,t,'<select data-delay="'+key+'">'+list(n)+'</select>');
  const n=(key,t)=>field(key,t,'<input type="number" step="0.001" min="0" max="50" data-delay="'+key+'" value="'+ns(state[key])+'">');
  const transitions=t=>t.events.length?t.events.map(e=>ns(e.time)+' ns → '+e.value).join('、'):'無';
  const rows=data?'<div data-delay-result><p role="status">取樣 '+ns(state.sample)+' ns：正常 '+data.result[0]+'／故障 '+data.result[1]+(data.detected?'，能區分。':'，不能區分。')+'</p><div class="scroll"><table><caption>目前電路的理想延遲結果</caption><thead><tr><th>訊號</th><th>起始值</th><th>轉換（ns）</th></tr></thead><tbody>'+
   [['A（正常）',data.a],['B（正常）',data.b],['正常輸出',data.normal],['故障輸出',data.slow]].map(([k,t])=>'<tr><th>'+k+'</th><td>'+t.initial+'</td><td>'+transitions(t)+'</td></tr>').join('')+
   '</tbody></table></div><button type="button" data-cmd="delay-export">匯出延遲結果 JSON</button></div>':'';
  return '<p>依目前電路追兩個輸入的 0→1；B 可維持 1。每個邏輯閘套同一個理想傳輸延遲，指定一處額外延遲。其他輸入沿用電路值。不是實體時序或量測。</p>'+
   '<div class="bar">'+field('late','B 狀態','<select data-delay="late"><option value="0">維持 1</option><option value="1">晚到</option></select>')+
   (state.late?n('bTime','B 上升（ns）'):'')+n('sample','取樣（ns）')+
   '<button type="button" data-cmd="delay-run">執行延遲測試</button></div>'+
   '<details data-delay-advanced'+(advanced?' open':'')+'><summary>接腳與延遲設定</summary><div class="bar">'+
   s('a','A 上升輸入',ins)+s('b','B 輸入',ins)+s('observe','觀測位置',nets)+s('site','額外延遲位置',nets)+
   n('aTime','A 上升（ns）')+n('gateDelay','每閘延遲（ns）')+n('extra','額外延遲（ns）')+'</div></details>'+(err?'<p data-delay-alert role="alert">'+esc(err)+'</p>':'')+rows;
 }
 return {render,sync(root){root.querySelectorAll('select[data-delay]').forEach(e=>e.value=e.dataset.delay==='late'?String(+state.late):state[e.dataset.delay]);const panel=root.querySelector('[data-delay-advanced]');if(panel)panel.ontoggle=()=>{advanced=panel.open;};},
  set(key,value){if(!Object.hasOwn(state,key))return;
   if(key==='late')state.late=value==='1';
   else if(typeof state[key]==='number'){const v=Number(value)*1000;state[key]=value.trim()&&Number.isFinite(v)&&Math.abs(v-Math.round(v))<1e-7?Math.round(v):NaN;}
   else state[key]=value;
   data=null;err='';
  },
  invalidate(){data=null;err='';},reset(settings){state={...settings};data=null;err='';},
  run(){data=null;err='';try{data=twoVectorDelay(getProject(),{...state,bTime:state.late?state.bTime:null});}catch(e){err=e.message;}},
  save(){if(data)download('u5-two-vector-delay.json',JSON.stringify({settings:state,data},null,2),'application/json');}
 };
}
