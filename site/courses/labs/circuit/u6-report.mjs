const loadOriginal=()=>import('../workspace/u6.mjs');
export const archivedURL=({report,condition}, native)=>native?'?'+new URLSearchParams({tool:'cad',evidence:'digital-ic-u6',report,condition}):'../workspace/?'+new URLSearchParams({course:'digital-ic',lab:'u6',report,condition});

function setupReportZoom(graphic){
 const doc=graphic.ownerDocument;
 if(!doc)return ()=>{};
 const make=(tag,cls,text)=>{
  const node=doc.createElement(tag);
  if(cls)node.className=cls;
  if(text)node.textContent=text;
  return node;
 };
 const dialog=make('dialog','u6-report-dialog');
 if(typeof dialog.showModal!=='function')return ()=>{};
 const open=make('button','u6-report-enlarge','放大報告圖');
 open.type='button';open.disabled=true;open.setAttribute('aria-haspopup','dialog');
 const heading=make('h4',null,'課程資料｜放大報告圖');
 heading.id='u6-report-dialog-title';
 dialog.setAttribute('aria-labelledby',heading.id);
 const selected=make('p','u6-report-dialog-selection');
 const close=make('button',null,'關閉');
 close.type='button';close.autofocus=true;
 const tools=make('div','u6-report-dialog-head');
 tools.append(heading,close);
 const canvas=make('div','u6-report-dialog-canvas');
 canvas.tabIndex=0;canvas.setAttribute('role','region');canvas.setAttribute('aria-label','報告圖，可水平捲動');
 dialog.append(tools,selected,canvas);
 graphic.before(open);
 graphic.after(dialog);
 let labels='';
 open.onclick=()=>{
  const svg=graphic.querySelector('svg');
  if(!svg||dialog.open)return;
  selected.textContent=labels;
  canvas.replaceChildren(svg.cloneNode(true));
  dialog.showModal();
  close.focus();
 };
 close.onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{
  canvas.replaceChildren();
  if(open.isConnected&&open.getClientRects().length)open.focus();
 });
 return controls=>{
  labels=controls.map(({value,options})=>options.find(o=>o.value===value)?.label).filter(Boolean).join('｜');
  open.disabled=!graphic.querySelector('svg');
 };
}

export function mountU6Evidence(root,{download,query,load=loadOriginal}){
 const el=k=>root.querySelector('[data-u6="'+k+'"]');
 const updateZoom=setupReportZoom(el('graphic'));
 let loaded=null,module,current,state;
 const refresh=()=>{
  current=module.frame(state);
  for(const {key,value,options} of current.controls){
   const select=el(key);select.replaceChildren(...options.map(o=>new Option(o.label,o.value)));select.value=value;
  }
  const dl=el('readings');
  dl.replaceChildren(...current.readings.flatMap(row=>{
   const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=row.label;dd.textContent=row.value;return [dt,dd];
  }));
  // Only the existing course renderer emits this bundled SVG; raw text stays a download.
  el('graphic').innerHTML=current.views[0].graphic;
  updateZoom(current.controls);
  el('note').textContent=current.note;
  el('share').href=archivedURL(state,true);
  el('legacy').href=archivedURL(state,false);
  el('source').textContent=current.exports[1].label;
 };
 const initialize=()=>{
  if(loaded)return loaded;
  el('status').textContent='正在載入原報告。';
  loaded=load().then(spec=>{
   module=spec;state=module.initial(query);refresh();
   el('content').hidden=false;el('status').textContent='已載入原課程資料。';
  }).catch(()=>{
   current=null;el('content').hidden=true;el('status').textContent='原報告載入失敗。可關閉再展開重試，或開啟原實驗。';loaded=null;
  });
  return loaded;
 };
 for(const key of ['report','condition'])el(key).onchange=e=>{if(!current)return;state=module.update(state,key,e.target.value);refresh();};
 for(const [key,index] of [['svg',0],['source',1]])el(key).onclick=()=>{
  if(!current)return;
  const item=current.exports[index];download(item.name,item.content(),item.type??(index===0?'image/svg+xml':'text/plain'));
 };
 root.addEventListener('toggle',()=>{if(root.open)initialize();});
 if(query.get('evidence')==='digital-ic-u6'){root.open=true;return initialize();}
}
