import {bistUI} from './bist-ui.mjs?v=1';
import {timingDelayUI} from './timing-delay-ui.mjs?v=2';
import {u5DelayLesson,delaySettings} from './timing-delay-entry.mjs?v=1';
import {u5FramesLesson,framesSettings} from './timing-frames-entry.mjs?v=1';
import {timingFrameUI} from './timing-frames-ui.mjs?v=2';
import {editableScanWaveform} from './scan-waveform.mjs?v=1';
import {scanCaseMode} from './scan-entry.mjs';
import {scanProject} from './scan-project.mjs?v=u7-4bit-1';
import {initial,frame as lessonFrame,update} from '../workspace/scan.mjs';
import {escape as esc} from '../../../vlsi-test/circuit-editor/schematic.mjs';
const opt=(v,label=v)=>'<option value="'+esc(String(v))+'">'+esc(String(label))+'</option>';
const bit=s=>s==='X'?'X':Number(s);
export function mountScan(root,{getProject,download,params,onExitCase=()=>{}}){
 let source=scanCaseMode(params)??'custom';
 let lesson=initial(params), view=source==='boundary'?'tap':'scan', data=[], cells=[], program='1 0 C 0 0', fault='', cursor=0, error='', customView='steps';
 const fixture=params.get('lesson')===u5FramesLesson;
 const delayExample=params.get('lesson')===u5DelayLesson;
 let analysisView=delayExample?'delay':fixture?'frames':params.get('analysis')==='bist'?'bist':'scan';
 const frames=timingFrameUI({getProject,download,initial:fixture?framesSettings:undefined});
 const tabs=()=>'<div class="bar" role="group" aria-label="循序測試工具"><button type="button" data-cmd="analysis-scan" aria-pressed="'+(analysisView==='scan')+'">掃描鏈</button><button type="button" data-cmd="analysis-frames" aria-pressed="'+(analysisView==='frames')+'">兩拍時間框架</button><button type="button" data-cmd="analysis-delay" aria-pressed="'+(analysisView==='delay')+'">兩向量延遲</button><button type="button" data-cmd="analysis-bist" aria-pressed="'+(analysisView==='bist')+'">LFSR／MISR</button></div>';
 const delay=timingDelayUI({getProject,download,initial:delayExample?delaySettings:undefined});
 const bist=bistUI({getProject,download});
 const optionList=(names)=>names.map(n=>opt(n.id,n.name)).join('');
 function features(){const p=getProject();return {
   input:p.nodes.filter(n=>n.type==='INPUT'),
   nets:p.nodes,
   outputs:p.nodes.filter(n=>n.type==='OUTPUT')
 };}
 function seed(){const {nets,outputs}=features(); return {initial:'X',capture:(outputs[0]??nets[0])?.id??'',feed:''};}
 function init(){if(!cells.length)cells=[seed(),seed()];}
 function render(){
  if(source!=='custom'){const f=lessonFrame(lesson);const chosen=f.views.find(x=>x.id===view)??f.views[0];
    root.innerHTML='<h2>掃描測試</h2>'+'<div class="bar"><strong>講義案例｜'+(source==='boundary'?'邊界掃描':'內部 Scan')+'</strong><button type="button" data-cmd="exit-case">使用目前電路</button></div><p>固定教材案例，不使用左側接線。</p>'+
    '<div class="bar">'+f.controls.filter(c=>c.key!=='mode').map(c=>'<span>' + esc(c.label)+' '+c.options.map(o=>'<button type="button" data-lesson="'+c.key+'" data-value="'+esc(String(o.value))+'" '+(o.disabled?'disabled':'')+(c.key!=='step'?' aria-pressed="'+String(c.value===String(o.value))+'"':'')+'>'+esc(o.label)+'</button>').join(' ')+' '+esc(c.indicator??'')+'</span>').join('')+'</div>'+
    '<div class="bar" role="group" aria-label="教材圖面">'+f.views.map(x=>'<button type="button" data-view="'+x.id+'" aria-pressed="'+(x.id===chosen.id)+'">'+esc(x.label)+'</button>').join('')+'</div>'+
    '<p role="status">'+esc(f.note)+'</p><div class="scroll">'+chosen.graphic+'</div><div class="bar">'+f.exports.map((x,i)=>'<button type="button" data-export="'+i+'">'+esc(x.label)+'</button>').join('')+'</div>';
    root.querySelectorAll('[data-export]').forEach((b,i)=>b.onclick=()=>{const a=f.exports[i];download(a.name,a.content(),a.type??'image/svg+xml');});
    return;
  }
  if(analysisView==='bist'){root.innerHTML='<h2>電路測試</h2>'+tabs()+bist.render();bist.sync(root);return;}
  if(analysisView==='delay'){root.innerHTML='<h2>循序測試</h2>'+tabs()+delay.render();delay.sync(root);return;}
  if(analysisView==='frames'){
   root.innerHTML='<h2>循序測試</h2>'+tabs()+frames.render();frames.sync(root);return;
  }
  init(); const {input,nets}=features(), frame=data[cursor];
  root.innerHTML='<h2>循序測試</h2>'+tabs()+'<p>用目前電路算擷取值，再把暫存器逐拍掃出。可讓 Q 接回任一輸入；沒指定的輸入沿用電路設定。</p>'+
  '<details ' +(frame?'':'open')+' class="steps"><summary>掃描鏈接線</summary><div class="scroll"><table><thead><tr><th>暫存器</th><th>初值</th><th>D 擷取來源</th><th>Q 接回輸入</th></tr></thead><tbody>'+
  cells.map((_,i)=>'<tr><th>Q'+(i+1)+'</th><td><select aria-label="Q'+(i+1)+' 初值" data-cell="'+i+'" data-key="initial">'+[0,1,'X'].map(b=>opt(b)).join('')+'</select></td><td><select aria-label="Q'+(i+1)+' 擷取來源" data-cell="'+i+'" data-key="capture">'+opt('','選擇')+optionList(nets)+'</select></td><td><select aria-label="Q'+(i+1)+' 接回輸入" data-cell="'+i+'" data-key="feed">'+opt('','不接回')+optionList(input)+'</select></td></tr>').join('')+
  '</tbody></table></div><div class="bar"><button type="button" data-cmd="add" '+(cells.length>=8?'disabled':'')+'>加一級</button><button type="button" data-cmd="remove" '+(cells.length<=1?'disabled':'')+'>移除末級</button></div></details>'+
  '<div class="bar"><label>逐拍操作 <input data-program maxlength="96" value="'+esc(program)+'"></label><label>固定故障 <select data-fault>'+opt('','無')+nets.flatMap(n=>[0,1].map(b=>opt(n.id+':'+b,n.name+' = '+b))).join('')+'</select></label><button type="button" data-cmd="run">執行掃描</button></div><p>用空格隔開：0／1／X 表示掃入，C 表示擷取。例如 1 0 C 0 0。</p>'+
  (error?'<p class="error" role="alert">'+esc(error)+'</p>':'')+
  (frame?'<div data-current-result>'+drawResult(frame)+'</div>':'');
  root.querySelectorAll('[data-cell]').forEach(e=>e.value=String(cells[Number(e.dataset.cell)][e.dataset.key]));
  root.querySelector('[data-fault]').value=fault;
 }
 function drawResult(f){const val=q=>q.map(v=>esc(String(v))).join(' → '), so=v=>v===null?'—':esc(String(v));
  return '<div class="bar" aria-label="自訂掃描步進"><button type="button" data-cmd="prev" '+(cursor===0?'disabled':'')+'>上一拍</button><output>第 '+(cursor+1)+'／'+data.length+' 拍</output><button type="button" data-cmd="next" '+(cursor===data.length-1?'disabled':'')+'>下一拍</button><button type="button" data-cmd="save">下載掃描 JSON</button></div>'+
  '<div class="bar" role="group" aria-label="掃描結果圖面">'+
  '<button type="button" data-cmd="steps-view" aria-pressed="'+(customView==='steps')+'">本拍資料</button>'+
  '<button type="button" data-cmd="wave-view" aria-pressed="'+(customView==='wave')+'">掃描波形</button>'+
  (customView==='wave'?'<button type="button" data-cmd="save-wave">匯出完整波形 SVG</button>':'')+'</div>'+
  (customView==='wave'?'<div class="scroll" tabindex="0" aria-label="掃描波形，可橫向捲動">'+editableScanWaveform(data,{index:cursor,fault:!!fault})+'</div>':'')+
  '<p role="status">'+(f.good.mode==='capture'?'擷取：同時讀取各 D，這拍不掃出。':f.observed?'掃移：掃出位已看到故障差異。':'掃移：從舊末級掃出，全部 Q 同時更新。')+'</p>'+
  (customView==='wave'?'':'<div class="scroll"><table><caption>Q₁ 到 Q'+cells.length+'（SI → SO）</caption><thead><tr><th></th><th>本拍之前</th><th>本拍之後</th><th>SO</th></tr></thead><tbody><tr><th>正常</th><td>'+val(f.good.before)+'</td><td>'+val(f.good.after)+'</td><td>'+so(f.good.serialOut)+'</td></tr>'+
  (fault?'<tr><th>故障</th><td>'+val(f.faulty.before)+'</td><td>'+val(f.faulty.after)+'</td><td>'+so(f.faulty.serialOut)+'</td></tr>':'')+ '</tbody></table></div>');
 }
 function invalidate(){data=[];cursor=0;error='';}
 const rerender=()=>{render();};
 root.addEventListener('input',e=>{const t=e.target;if(t.matches('input[data-delay]')){delay.set(t.dataset.delay,t.value);root.querySelector('[data-delay-result]')?.remove();root.querySelector('[data-delay-alert]')?.remove();}});
 root.addEventListener('input',e=>{const t=e.target;if(t.matches('input[data-bist]')){bist.set(t.dataset.bist,t.value);root.querySelector('[data-bist-result]')?.remove();root.querySelector('[data-bist-alert]')?.remove();}});
 root.addEventListener('change',e=>{
  let t=e.target;
  if(source!=='custom')return;
  if(t.matches('[data-delay]')){const k=t.dataset.delay;delay.set(k,t.value);if(t.matches('input'))return;render();root.querySelector('[data-delay='+k+']')?.focus();return;}
  if(t.matches('[data-timeframe]')){frames.set(t.dataset.timeframe,t.value);render();root.querySelector('[data-timeframe='+t.dataset.timeframe+']')?.focus();return;}
  if(t.matches('[data-bist]')){const k=t.dataset.bist;bist.set(k,t.value);if(t.matches('input'))return;render();const group=root.querySelector('details');if(group)group.open=true;root.querySelector('[data-bist='+k+']')?.focus();return;}
  if(t.matches('[data-cell]')){const k=t.dataset.key;cells[Number(t.dataset.cell)][k]=k==='initial'?bit(t.value):t.value;}
  if(t.matches('[data-program]')){program=t.value;invalidate();root.querySelector('[data-current-result]')?.remove();return;}
  if(t.matches('[data-fault]'))fault=t.value;
  invalidate();rerender();
 });
 root.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  const {lesson:action,value,view:requested,cmd}=t.dataset;
  if(action){lesson=update(lesson,action,value);render();return;}
  if(requested){view=requested;render();return;}
  if(!cmd)return;
  if(cmd==='delay-run'){delay.run();render();root.querySelector('[data-cmd=delay-run]')?.focus();return;}
  if(cmd==='delay-export'){delay.save();return;}
  if(cmd==='bist-run'){bist.run();render();root.querySelector('[data-cmd=bist-run]')?.focus();return;}
  if(cmd==='bist-export'){bist.save();return;}
  if(['analysis-scan','analysis-frames','analysis-delay','analysis-bist'].includes(cmd)){analysisView=cmd.slice(9);render();root.querySelector('[data-cmd='+cmd+']')?.focus();return;}
  if(cmd==='timeframe-run'){frames.run();render();root.querySelector('[data-cmd=timeframe-run]')?.focus();return;}
  if(cmd==='timeframe-export'){frames.save();return;}
  if(cmd==='exit-case'&&source!=='custom'){source='custom';onExitCase();render();root.querySelector('[data-program]')?.focus();return;}
  if(cmd==='add'||cmd==='remove'){cmd==='add'?cells.push(seed()):cells.pop();invalidate();}
  if(cmd==='prev')cursor=Math.max(0,cursor-1);
  if(cmd==='next')cursor=Math.min(data.length-1,cursor+1);
  if(cmd==='run'){
   program=root.querySelector('[data-program]').value;invalidate();
   try{
    const [site,b]=fault.split(':');const ops=program.toUpperCase().trim().split(/\s+/).map(v=>v==='C'?{mode:'capture'}:{mode:'shift',si:/^[01X]$/.test(v)?bit(v):undefined});
    data=scanProject(getProject(),cells,ops,fault?{site,bit:Number(b)}:null);
   }catch(err){error=err.message;}
  }
  if(cmd==='steps-view')customView='steps';
  if(cmd==='wave-view')customView='wave';
  if(cmd==='save-wave'&&data.length)download('scan-current-waveform.svg',editableScanWaveform(data,{index:cursor,full:true,fault:!!fault}),'image/svg+xml');
  if(cmd==='save'&&data.length)download('scan-project.json',JSON.stringify({circuit:getProject(),cells,program,fault,trace:data},null,2),'application/json');
  rerender();
 });
 return {open:render,isFrameView:()=>analysisView!=='scan',resetDelay(){if(delayExample){delay.reset(delaySettings);analysisView='delay';render();}},resetFrames(){if(fixture){frames.reset(framesSettings);analysisView='frames';render();}},invalidate(){invalidate();frames.invalidate();delay.invalidate();bist.invalidate();if(!root.hidden)render();}};
}
