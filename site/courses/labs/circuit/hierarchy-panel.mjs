import {mountHierarchyNetlist} from './hierarchy-netlist-ui.mjs?v=u7-net-jump-1';
import {mountHierarchyWave} from './hierarchy-wave-ui.mjs?v=u7-ab-1';
import {createEditor,maxProjectBytes} from './hierarchy-state.mjs?v=u7-hier-wave-1';
import {drawGraph} from './hierarchy-graph.mjs?v=u7-tree-schematic-4';

const stageInfo={
 zero:'常數 0',left:'第 1 組：A、B、C',right:'第 2 組：D、E、F',
 third:'第 3 組：兩列 S ＋右側進位',fourth:'第 4 組：左側進位繞過第 3 組',
 final:'最終加法器',
};
const label=id=>stageInfo[id]??(/^col\d+$/.test(id)?'第 '+id.slice(3)+' 欄':id);
export function mountHierarchy(host,editor=createEditor()){
 const doc=host.ownerDocument;
 const el=(name,t='')=>{const n=doc.createElement(name);n.textContent=t;return n;};
 const app=el('section');app.className='hier-app';
 const h=el('h2','U7｜可編輯的六列壓縮樹');h.id='hier-title';app.setAttribute('aria-labelledby',h.id);
 const legacy=el('a','原課程：四欄與六列壓縮樹');legacy.href='../workspace/?course=digital-ic&lab=u7&mode=csa';
 const ordinary=el('a','回一般電路工作台');ordinary.href='./';
 const labels=el('div');labels.className='hier-links';labels.append(ordinary,legacy);
 const head=el('div');head.className='hier-head';head.append(h);
 // Controls are mounted once to preserve keyboard focus while a value changes.
 const inputs=el('div');inputs.className='hier-inputs';
 const inputFields='ABCDEF'.split('').map((name,index)=>{
  const row=el('label',name+' '),s=el('select'); s.setAttribute('aria-label',name+'（0 到 15）');
  for(let i=0;i<16;i++){const option=el('option',String(i));option.value=String(i);s.append(option);}
  s.onchange=()=>act(()=>editor.inputs(index,Number(s.value)));
  row.append(s);inputs.append(row);return s;
 });
 const btn=(text,fn)=>{const e=el('button',text);e.type='button';e.onclick=fn;return e;};
 const nav=el('nav');nav.className='hier-path';nav.setAttribute('aria-label','目前模組路徑');
 const work=el('div');work.className='hier-work';
 const canvas=el('section');canvas.className='hier-canvas';
 const panel=el('aside');panel.className='hier-panel';
 work.append(canvas,panel);
 const total=el('output');total.className='hier-total';total.setAttribute('aria-live','polite');
 const note=el('p');note.className='hier-status';note.setAttribute('role','status');
 const footer=el('div');footer.className='hier-actions';
 const undo=btn('復原',()=>act(()=>editor.undo())),reset=btn('還原範例',()=>act(()=>editor.reset()));
 const file=el('input');
 file.type='file';file.accept='.json,application/json';file.hidden=true;file.setAttribute('aria-label','選擇六列壓縮樹階層 JSON');
 const save=btn('下載階層 JSON',()=>{
  const win=doc.defaultView;
  const url=win.URL.createObjectURL(new win.Blob([editor.exportJSON()],{type:'application/json'}));
  const a=el('a');a.href=url;a.download='U7-六列壓縮樹-階層.json';app.append(a);a.click();a.remove();
  win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);
 });
 const open=btn('開啟階層 JSON',()=>file.click());
 let loadAttempt=0;
 file.onchange=async()=>{
  const input=file.files?.[0];
  file.value='';
  if(!input)return;
  const thisAttempt=++loadAttempt;
  try{
   if(input.size>maxProjectBytes)throw Error('階層 JSON 超過 16 KiB。');
   const text=await input.text();
   if(thisAttempt!==loadAttempt)return;
   act(()=>editor.importJSON(text));
  }catch(e){if(thisAttempt===loadAttempt)act(()=>{throw e;});}
  if(thisAttempt===loadAttempt)open.focus();
 };
 footer.append(undo,reset,save,open,file);
 const pane=el('section');pane.id='hier-wave';pane.hidden=true;pane.className='hier-canvas';
 const waveform=mountHierarchyWave(pane,{editor});
 const nets=el('section');nets.id='hier-netlist';nets.hidden=true;nets.className='hier-canvas';
 const netlist=mountHierarchyNetlist(nets,{editor,openWave(selection){
  waveform.selectNet(selection);chooseView('wave');waveBtn.focus();
 },openCircuit(endpoint){
  const trail=endpoint.path.split('/'),node=trail.pop();
  chooseView('circuit');path=trail.join('/');selected=node;pin=String(endpoint.pinIndex);
  inspectorOpened=true;error='';render('selected');
 }});
 const tabs=el('div');tabs.className='hier-mode-selector';tabs.setAttribute('aria-label','階層工作台工具');tabs.setAttribute('role','group');
 const circuitBtn=btn('電路圖',()=>chooseView('circuit')),waveBtn=btn('波形',()=>chooseView('wave')),
  netBtn=btn('網表',()=>chooseView('net'));
 circuitBtn.setAttribute('aria-controls','hier-schematic');waveBtn.setAttribute('aria-controls','hier-wave');
 work.id='hier-schematic';netBtn.setAttribute('aria-controls','hier-netlist');tabs.append(circuitBtn,waveBtn,netBtn);
 function chooseView(mode){
  circuitBtn.setAttribute('aria-pressed',String(mode==='circuit'));
  waveBtn.setAttribute('aria-pressed',String(mode==='wave'));netBtn.setAttribute('aria-pressed',String(mode==='net'));
  pane.hidden=mode!=='wave';nets.hidden=mode!=='net';work.hidden=mode!=='circuit';nav.hidden=work.hidden;note.hidden=work.hidden;
  if(mode==='net')netlist.refresh();
 }
 chooseView('circuit');
 const opts=el('details');opts.className='hier-options';
 opts.append(el('summary','輸入設定與階層 JSON'),inputs,footer,labels,
  el('p','可查看目前接線的數位讀數及教學 CMOS 波形，不提供階層版圖或 ATPG。改動不覆蓋一般電路。'));
 app.append(head,total,tabs,nav,work,pane,nets,note,opts);
 host.replaceChildren(app);
 host.hidden=false;
 let path='tree',selected='right',pin='a2',error='',inspectorOpened=false;
 function jump(to,id,p=''){
  path=to;selected=id;pin=p;error='';render('scope');
 }
 function showSelectedNet(){
  chooseView('net');
  if(!netlist.showInput({scope:path,node:selected,pin}))netBtn.focus();
 }
 function act(fn,focus){
  const start=editor.result;
  try{fn();error='';}catch(e){error=e.message;}
  if(editor.result!==start){
   waveform.invalidate('目前接線或輸入已變更，請重跑波形。');
   if(!nets.hidden)netlist.refresh();
  }
  render(focus);
 }
 const sec=(title,o)=>{
  const side=el('details');side.open=host.ownerDocument.defaultView?.innerWidth>=850;
  const list=el('div');list.className='hier-values';
  for(const [id,val] of Object.entries(o))list.append(el('span',id+' '+val));
  side.append(el('summary',title),list);return side;
 };
 function render(focus){
  const mobile=doc.defaultView?.matchMedia?.('(max-width: 740px)')?.matches??false;
  const {def,view}=editor.describe(path);
  editor.values.forEach((value,i)=>{inputFields[i].value=String(value);});
  undo.disabled=!editor.canUndo;
  total.textContent='目前接線輸出：'+editor.result.total+'（'+editor.result.total.toString(2).padStart(8,'0')+'）';
  note.textContent=error||editor.message||'先試右側第 2 組：把 a2 由 d2 改接 d3。維持預設輸入會從 42 變成 38。';
  const steps=path.split('/');
  nav.replaceChildren(...steps.map((id,i)=>{
   const t=i===0?'六列樹':label(id);
   if(i===steps.length-1){const current=el('span',t);current.setAttribute('aria-current','location');return current;}
   return btn(t,()=>jump(steps.slice(0,i+1).join('/'),steps[i+1]));
  }));
  const heading=el('h3',steps.length===1?'目前層：六列樹':'目前層：'+label(steps.at(-1)));heading.tabIndex=-1;
  const node=def.nodes.find(n=>n.id===selected);
  if(node){
   const links=editor.links(path,node.id);
   pin=links.some(x=>x.key===pin)?pin:links[0]?.key??'';
  }
  const graph=drawGraph(doc,def,path,view,{
   title:label,selected,pin,mobile,
   choose(id){if(selected!==id)pin='';selected=id;error='';inspectorOpened=true;render('selected');},
   readStage(id){
    const stage=editor.result[id];
    if(stage)return 'S '+stage.sumRow+' · 2K '+stage.shifted;
    if(id==='final')return '總和 '+editor.result.total;
    return Object.entries(editor.result.scope(path+'/'+id).outputs).map(([k,v])=>k+' '+v).join(' · ');
   }
  });
  const viewport=el('div');viewport.className='hier-graph-scroll';viewport.tabIndex=0;
  viewport.setAttribute('aria-label','本層電路圖');
  viewport.append(graph);
  const inputsBox=sec('本層輸入',view.inputs),outputsBox=sec('本層輸出',view.outputs);
  inputsBox.open=false;outputsBox.open=false;
  const line=el('p');
  line.className='hier-graph-note';
  const source=node&&editor.links(path,node.id).find(p=>p.key===pin)?.value;
  line.textContent=source===undefined?'點圖上的元件選擇接線。':'目前選取：'+source+' → '+node.id+'.'+pin;
  const legend=el('p',steps.length===1?'A–F 各 4 位元。S 是和；K 是進位，接到下一個權重（左移一位）。點元件可查看或改接線。':'點圖上的閘或接腳方塊，再到接線區檢視或改線。');
  legend.className='hier-legend';
  canvas.replaceChildren(heading,viewport,line,legend,inputsBox,outputsBox);
  const side=el('h3',node?'接線｜'+label(node.id):'接線工具');
  panel.hidden=mobile&&!inspectorOpened;
  panel.replaceChildren(side);
  if(!node)panel.append(el('p','點選左側模組或邏輯閘，查看並修改輸入接腳。'));
  else {
   if(node.module)panel.append(btn(steps.length===1?'進入模組':'查看全加器',()=>jump(path+'/'+node.id,null)));
   const links=editor.links(path,node.id);
   if(!links.length)panel.append(el('p','此元件沒有輸入接腳。'));
   else {
    pin=links.some(x=>x.key===pin)?pin:links[0].key;
    const pinLabel=el('label','輸入接腳 ');
    const pins=el('select');pins.setAttribute('aria-label','輸入接腳');
    for(const item of links){const opt=el('option',item.key+' ← '+item.value);opt.value=item.key;pins.append(opt);}
    pins.value=pin;
    pins.onchange=()=>{pin=pins.value;render('pin');};pinLabel.append(pins);
    const sourceLabel=el('label','來源 ');
    const sources=el('select');sources.setAttribute('aria-label','接線來源');
    for(const source of editor.sources(path,node.id)){const opt=el('option',source);opt.value=source;sources.append(opt);}
    sources.value=links.find(x=>x.key===pin).value;sourceLabel.append(sources);
    const apply=btn('套用接線',()=>act(()=>editor.rewire(path,node.id,pin,sources.value),'apply'));
    panel.append(pinLabel,sourceLabel,apply,btn('查看此接腳網表',showSelectedNet));
    if(node.module){
     const v=editor.result.scope(path+'/'+node.id);
     panel.append(sec('目前接腳讀值',v.inputs),sec('目前輸出讀值',v.outputs));
    }
    if(focus==='pin')pins.focus();
    if(focus==='apply')apply.focus();
   }
  }
  if(focus==='scope')heading.focus();
  if(focus==='selected')graph.querySelector('[data-select="'+selected+'"]')?.focus();
 }
 doc.defaultView?.matchMedia?.('(max-width: 740px)')?.addEventListener?.('change',()=>render());
 render();return {editor};
}
