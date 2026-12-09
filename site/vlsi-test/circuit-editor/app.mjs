import {ports, dimensions, validate, validateFault, simulator, sample, examples} from './engine.mjs';
import {escape, schematic} from './schematic.mjs';
import {searchTest} from './atpg.mjs';
const $ = id => document.getElementById(id);
const {width,height,gateWidth:gw,gateHeight:gh} = dimensions;
const find = id => nodes.find(n=>n.id===id);
const inputNodes = () => nodes.filter(n=>n.kind==='INPUT');
const outputNodes = () => nodes.filter(n=>n.kind==='OUTPUT');
let nodes = sample(), values = {n1:1,n2:1,n3:0,n4:0};
let fault = {id:'n5',value:0}, selected = 'n5', source = null, drag = null;
let result = null, sweep = [], pendingAction = null, dirty = false;
let frames=[], frameIndex=0;

function hint(message) { $('hint').textContent = message; }
function vector() { return inputNodes().map(n=>values[n.id] ?? 0); }
function label(n) { return n.label + ' · ' + n.kind; }
function resetResult() { result=null; sweep=[]; frames=[]; frameIndex=0; }

function diagram(interactive) {
  return schematic({nodes,result,fault,interactive,selected,source});
}

const faultKey = fault => fault ? fault.id+(fault.index===undefined?'':':'+fault.index) : '';
function faultOptions() {
  return options(true)+nodes.map(n=>n.inputs.map((id,i)=>id ?
    '<option value="'+n.id+':'+i+'">'+escape(find(id).label+' → '+n.label+' IN '+(i+1))+'</option>':'').join('')).join('');
}

function options(allowBlank) {
  return (allowBlank?'<option value="">未選擇</option>':'')+
    nodes.filter(n=>n.kind!=='OUTPUT').map(n=>'<option value="'+n.id+'">'+escape(label(n))+'</option>').join('');
}

function render() {
  renderBoard();
  $('inputs').innerHTML=inputNodes().map(n=>'<button data-input="'+n.id+'" aria-pressed="'+!!values[n.id]+'">'+
    escape(n.label)+': '+(values[n.id]??0)+'</button>').join('') || '<span>先加入 INPUT。</span>';
  $('fault').innerHTML=faultOptions();
  $('fault').value=faultKey(fault);
  $('stuck').value=fault?.value??0;
  const node=find(selected);
  $('inspector').innerHTML='<h2>元件與接線</h2>'+(node?
    '<label for="name">名稱 · '+node.kind+'</label><input id="name" type="text" maxlength="12" value="'+escape(node.label)+'">'+
    node.inputs.map((_,i)=>'<label for="pin'+i+'">IN '+(i+1)+'</label><select id="pin'+i+'" data-link="'+i+'">'+options(true)+'</select>').join('')+
    '<div class="toolbar"><button id="remove" class="danger">刪除元件</button></div>':'<p>選取一個元件，即可命名或設定接線。</p>');
  node?.inputs.forEach((id,i)=>$('pin'+i).value=id??'');
  renderResult();
}

function renderBoard() {
  const frame=frames[frameIndex];
  $('atpg').hidden=!frame;
  $('board').closest('.editor').classList.toggle('atpg-active',!!frame);
  if(!frame) { $('board').innerHTML=diagram(true);return; }
  $('board').innerHTML=schematic({nodes,result:frame.run,fault,interactive:false});
  $('atpg-count').textContent=(frameIndex+1)+'／'+frames.length;
  $('atpg-note').textContent=frame.detail;
  $('atpg-prev').disabled=frameIndex===0;
  $('atpg-next').disabled=frameIndex>=frames.length-1;
  $('atpg-apply').hidden=frame.kind!=='found';
}

const bits = (run,key) => outputNodes().map(n=>run[key].get(n.id)).join('');
function outcome(r) { return !fault?'正常':r.detected?'已偵測':r.activated?'已激發，輸出遮蔽':'未激發'; }
function renderResult() {
  if (!result) { $('quick').textContent=''; $('result').textContent = '設定輸入後開始測試。'; return; }
  const names=outputNodes().map(n=>n.label).join('、');
  $('quick').textContent=outcome(result)+' · '+names+' '+bits(result,'good')+' → '+bits(result,'faulty');
  const summary='<p><strong>'+escape(outcome(result))+'</strong> · '+escape(names)+
    ' 正常 '+bits(result,'good')+' ／ 故障 '+bits(result,'faulty')+'</p>';
  $('result').innerHTML=summary+(sweep.length?
    '<p>此故障由 '+sweep.filter(r=>r.detected).length+'／'+sweep.length+' 個向量偵測</p>'+
    '<div class="scroll"><table><thead><tr><th>向量</th><th>正常</th><th>故障</th><th>結果</th></tr></thead><tbody>'+
    sweep.map((r,i)=>'<tr><td><button data-row="'+i+'" aria-pressed="'+(result===r)+'">'+r.vector.join('')+
      '</button></td><td>'+bits(r,'good')+'</td><td>'+bits(r,'faulty')+'</td><td>'+outcome(r)+'</td></tr>').join('')+
    '</tbody></table></div>':'');
}

function connect(id,index,from) {
  const n=find(id), previous=n.inputs[index];
  n.inputs[index]=from;
  try { validate(nodes); } catch(error) { n.inputs[index]=previous; throw error; }
  if(fault?.id===id && fault.index===index && !from) fault=null;
  dirty=true;
  resetResult();
}

function boardAction(event) {
  const pin=event.target.closest('[data-port]');
  try {
    if(pin) {
      const {port,id,index}=pin.dataset;
      if(port==='out') { source=source===id?null:id; hint(source?find(id).label+' OUT 已選，請選 IN。':'已取消選線。'); }
      else if(source) { connect(id,Number(index),source); source=null; selected=id; hint('已接線。'); }
      else { selected=id; hint('先選來源 OUT，或用元件設定指定來源。'); }
    } else {
      const gate=event.target.closest('[data-gate]');
      if(!gate) return;
      selected=gate.dataset.gate;
    }
  } catch(error) { hint(error.message); }
  render();
}

function add(kind) {
  if(nodes.length>=60) { hint('已達 60 個元件。'); return; }
  let i=1;
  while(find('n'+i)) i++;
  const slots=Array.from({length:20},(_,s)=>({x:8+(s%5)*129,y:10+Math.floor(s/5)*81}));
  const position=slots.find(p=>nodes.every(n=>Math.abs(n.x-p.x)>=gw || Math.abs(n.y-p.y)>=gh))||slots[i%slots.length];
  nodes.push({id:'n'+i,kind,label:kind==='INPUT'?'I'+i:kind==='OUTPUT'?'Y'+i:'N'+i,...position,inputs:Array(ports[kind]).fill(null)});
  selected='n'+i;
  dirty=true;
  resetResult();
  render();
}

function test(all) {
  try {
    frames=[];frameIndex=0;
    const simulate=simulator(nodes,fault);
    const n=inputNodes().length;
    if(all && n>8) throw Error('窮舉最多支援 8 個輸入。');
    sweep=all?Array.from({length:2**n},(_,i)=>simulate(i.toString(2).padStart(n,'0').split('').map(Number))):[];
    result=sweep.find(r=>r.vector.join('')===vector().join(''))||simulate(vector());
    hint('紅字為正常／故障值，藍色 × 標示故障點。');
    render();
  } catch(error) { $('result').textContent=error.message; hint(error.message); }
}

function download(data,name,type) {
  const href=URL.createObjectURL(new Blob([data],{type}));
  const a=document.createElement('a'); a.href=href; a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(href),1000);
}

function install(data) {
  nodes=data.nodes; values=data.values??{}; fault=data.fault??null;
  selected=null; source=null; dirty=false;
  resetResult();
  render();
  if(data.tested) test(false);
}

function replace(action) {
  if(!dirty) { action(); return; }
  pendingAction=action;
  $('confirm').returnValue='cancel';
  $('confirm').showModal();
}

$('parts').innerHTML=Object.keys(ports).map(kind=>'<button data-kind="'+kind+'">'+kind+'</button>').join('');
$('parts').addEventListener('click',e=>{if(e.target.dataset.kind) add(e.target.dataset.kind);});
$('board').addEventListener('click',boardAction);
$('board').addEventListener('keydown',e=>{
  if(e.key==='Enter' || e.key===' ') {
    e.preventDefault();
    const key=e.target.dataset;
    boardAction(e);
    const target=key.port ? '[data-id="'+key.id+'"][data-port="'+key.port+'"][data-index="'+key.index+'"]' : '[data-gate="'+key.gate+'"]';
    $('board').querySelector(target)?.focus();
  }
});
$('board').addEventListener('pointerdown',e=>{
  const gate=e.target.closest('[data-gate]');
  if(!gate || e.target.closest('[data-port]') || e.button!==0) return;
  const n=find(gate.dataset.gate), box=$('board').querySelector('svg').getBoundingClientRect();
  drag={n,startX:e.clientX,startY:e.clientY,x:n.x,y:n.y,sx:width/box.width,sy:height/box.height,moved:false};
});
window.addEventListener('pointermove',e=>{
  if(!drag) return;
  const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
  if(!drag.moved && Math.abs(dx)+Math.abs(dy)<5) return;
  drag.moved=true;dirty=true;selected=drag.n.id;
  drag.n.x=Math.max(8,Math.min(width-gw-8,Math.round(drag.x+dx*drag.sx)));
  drag.n.y=Math.max(0,Math.min(height-gh,Math.round(drag.y+dy*drag.sy)));
  $('board').innerHTML=diagram(true);
});
function endDrag() { if(drag?.moved) render(); drag=null; }
window.addEventListener('pointerup',endDrag);
window.addEventListener('pointercancel',endDrag);
$('inspector').addEventListener('change',e=>{
  try {
    if(e.target.id==='name') { const name=e.target.value.trim(); if(name) { find(selected).label=name; dirty=true; } }
    else if(e.target.matches('[data-link]')) connect(selected,Number(e.target.dataset.link),e.target.value||null);
  } catch(error) { hint(error.message); }
  render();
});
$('inspector').addEventListener('click',e=>{
  if(e.target.id!=='remove') return;
  nodes=nodes.filter(n=>n.id!==selected);
  nodes.forEach(n=>n.inputs=n.inputs.map(id=>id===selected?null:id));
  delete values[selected];
  if(fault?.id===selected || (fault?.index!==undefined && !find(fault.id)?.inputs[fault.index])) fault=null;
  if(source===selected) source=null;
  selected=null;dirty=true;resetResult();render();
});
$('inputs').addEventListener('click',e=>{
  const id=e.target.dataset.input;
  if(id) { values[id]=1-(values[id]??0); dirty=true; resetResult(); render(); $('inputs').querySelector('[data-input="'+id+'"]').focus(); }
});
for(const id of ['fault','stuck']) $(id).addEventListener('change',()=>{
  const [id,index]=$('fault').value.split(':');
  fault=id?{id,value:Number($('stuck').value),...(index===undefined?{}:{index:Number(index)})}:null;
  dirty=true;resetResult();render();
});
$('result').addEventListener('click',e=>{
  if(!e.target.matches('[data-row]')) return;
  const row=e.target.dataset.row;
  result=sweep[Number(row)];
  inputNodes().forEach((n,i)=>values[n.id]=result.vector[i]);dirty=true;
  render();$('result').querySelector('[data-row="'+row+'"]').focus();
});
$('example').onclick=()=>replace(()=>install(examples[$('preset').value]()));
$('blank').onclick=()=>replace(()=>install({nodes:[]}));
$('confirm').addEventListener('close',()=>{if($('confirm').returnValue==='replace') pendingAction?.();pendingAction=null;});
$('run').onclick=()=>test(false);
$('sweep').onclick=()=>test(true);
$('atpg-go').onclick=()=>{
  try {
    frames=searchTest(nodes,fault);frameIndex=0;renderBoard();
    $('board').closest('.editor').scrollIntoView({block:'start'});
    $('atpg-next').focus({preventScroll:true});
  } catch(error) {hint(error.message);$('result').textContent=error.message;}
};
$('atpg-next').onclick=()=>{frameIndex++;renderBoard();if($('atpg-next').disabled) $('atpg-apply').hidden?$('atpg-prev').focus():$('atpg-apply').focus();};
$('atpg-prev').onclick=()=>{frameIndex--;renderBoard();if($('atpg-prev').disabled) $('atpg-next').focus();};
$('atpg-close').onclick=()=>{frames=[];frameIndex=0;renderBoard();$('atpg-go').focus();};
$('atpg-apply').onclick=()=>{
  const frame=frames[frameIndex];
  inputNodes().forEach((n,i)=>values[n.id]=frame.run.vector[i]);
  dirty=true;test(false);
};
$('atpg-export').onclick=()=>{
  const frame=frames[frameIndex];
  const footer='Step '+(frameIndex+1)+' / '+frames.length+' · '+frame.en+' · '+frame.run.vector.join('');
  download(schematic({nodes,result:frame.run,fault,interactive:false,footer}),'atpg-step-'+(frameIndex+1)+'.svg','image/svg+xml');
};
$('save').onclick=()=>{download(JSON.stringify({version:1,nodes,values,fault,tested:!!result},null,2),'circuit.json','application/json');dirty=false;};
$('export').onclick=()=>download(diagram(false),'vlsi-test.svg','image/svg+xml');
$('load').addEventListener('change',async e=>{
  try {
    const file=e.target.files[0];
    if(!file) return;
    if(file.size>100000) throw Error('電路檔案過大。');
    const data=JSON.parse(await file.text());
    if(data.version!==1) throw Error('只支援工作台的 JSON 版本 1。');
    validate(data.nodes);
    const importedValues={};
    for(const n of data.nodes.filter(n=>n.kind==='INPUT')) {
      const bit=data.values?.[n.id]??0;
      if(bit!==0 && bit!==1) throw Error('輸入只能是 0 或 1。');
      importedValues[n.id]=bit;
    }
    validateFault(data.nodes,data.fault);
    replace(()=>install({nodes:data.nodes,values:importedValues,fault:data.fault,tested:data.tested===true}));
  } catch(error) { hint('無法開啟 JSON。'+error.message); }
  finally { e.target.value=''; }
});
render();
test(false);
