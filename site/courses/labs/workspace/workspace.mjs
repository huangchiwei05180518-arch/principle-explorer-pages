import {oldScanDestination} from '../circuit/scan-entry.mjs';
import {oldFlowDestination} from '../circuit/flow-entry.mjs';
import {oldRoutingDestination} from '../circuit/routing-entry.mjs';
import {oldPlacementDestination} from '../circuit/placement-entry.mjs';
import {oldAtpgDestination} from '../circuit/atpg-entry.mjs';
import {oldPracticeDestination} from '../circuit/net-entry.mjs';
import {schedulingEntry} from './scheduling-entry.mjs?v=feasible-1';
import {escape} from './svg.mjs';
import {availableCourses,chooseExperiment,resolveExperimentEntry,primaryExperiments,u2Navigation} from './experiments.mjs?v=u2-native-1';

const $=id=>document.getElementById(id);
const picker=$('experiment'),controls=$('controls'),tabs=$('view-tabs'),graphs=$('graphs'),exports=$('exports'),feedback=$('feedback');
const u2CasePicker=$('u2-case'),u2CaseField=$('u2-case-field');
const stage=document.querySelector('.bench-stage'),actionBar=document.querySelector('.bench-actions');
const viewMode=$('view-mode');
const editorHost=$('u2-editor-host');
let editorKey=null,editorActive=false;
const editorSource=new URL('../u2-resource-scheduling/editor/',import.meta.url);
const back=$('workspace-back'),title=$('workspace-title'),unit=$('current-unit'),courseEntry=$('course-entry');
const share=$('share-state'),shareMessage=$('share-message'),shareManual=$('share-manual'),shareInput=$('share-url');
const overview=new URL(back.href);
const sessions=new Map();
let active,scope,revision=0;
const isQuick=()=>!!active?.frame.quick&&active.view==='quick';
const defaultView=()=>active.frame.quick?'quick':active.frame.views[0].id;

function setNavigation(config) {
  const isCourse=scope.length===1;
  const makeOptions=course=>primaryExperiments(course).map(experiment=>new Option(experiment.title,experiment.id));
  const u2=u2Navigation(config);
  picker.replaceChildren(...scope.flatMap(course=>{
    if(isCourse) return makeOptions(course);
    const group=document.createElement('optgroup');
    group.label=course.title;
    group.append(...makeOptions(course));
    return [group];
  }));
  picker.value=u2?'u2':config.id;
  u2CaseField.hidden=!u2;
  u2CasePicker.replaceChildren(...(u2??[]).map(e=>new Option(e.title,e.id)));
  if(u2)u2CasePicker.value=config.id;
  picker.hidden=picker.options.length===1;
  $('ordinary-scheduling').hidden=$('hu-scheduling').hidden=$('force-scheduling').hidden=config.id!=='l11-methods';
  title.textContent=isCourse?config.course.title:'工程實驗工作區';
  document.title=(isCourse?config.title+'｜'+config.course.title:title.textContent)+'｜原理探索所';
  unit.textContent=config.title;
  unit.hidden=!isCourse||!picker.hidden;
  courseEntry.textContent=config.course.title;
  courseEntry.hidden=isCourse;
  if(!isCourse) courseEntry.href='?'+new URLSearchParams({course:config.course.id,lab:config.id});
  const returnUrl=new URL(overview);
  if(isCourse&&location.protocol!=='file:') returnUrl.hash=config.course.entry;
  back.href=returnUrl;
}

function button(control,option){
  const pressed=control.value===undefined?'':` aria-pressed="${control.value===option.value}"`;
  return `<button type="button" data-key="${escape(control.key)}" data-value="${escape(option.value)}" aria-label="${escape(option.name??option.label)}"${pressed}${option.disabled?' disabled':''}>${escape(option.label)}</button>`;
}
function controlHtml(control){
  const {key,label,options,value,indicator}=control;
  if(control.kind==='select'){
    return `<label><span class="bench-sr">${escape(label)}</span><select data-key="${escape(key)}" aria-label="${escape(label)}">`+
      options.map(o=>`<option value="${escape(o.value)}"${o.value===value?' selected':''}>${escape(o.label)}</option>`).join('')+'</select></label>';
  }
  const content=options.map(option=>button(control,option));
  if(indicator) content.splice(1,0,`<output>${escape(indicator)}</output>`);
  return `<div class="bench-control-group" role="group" aria-label="${escape(label)}">${content.join('')}</div>`;
}
function stateUrl(courseId) {
  const url=new URL(location.href);
  url.search='';
  if(courseId) url.searchParams.set('course',courseId);
  if(active.id==='hypergraph')url.searchParams.set('preset','lecture');
  url.searchParams.set('lab',active.id);
  for(const [key,value] of Object.entries(active.module.parameters(active.state))) url.searchParams.set(key,value);
  if(active.view!==defaultView()) url.searchParams.set('view',active.view);
  return url;
}
function writeUrl(push=false){
  const courseId=scope.length===1?scope[0].id:null;
  const url=stateUrl(courseId);
  if(courseId&&location.protocol==='file:'){
    back.href=stateUrl(null);
    back.textContent='← 全部實驗';
  }else{
    back.textContent='← 實驗總覽';
  }
  if(!courseId) courseEntry.href=stateUrl(active.course.id);
  if(editorActive)return;
  if(url.href!==location.href){
    clearShareMessage();
    history[push?'pushState':'replaceState'](null,'',url);
  }
}
function clearShareMessage(){
  shareMessage.hidden=true;
  shareMessage.textContent='';
  shareManual.hidden=true;
}
function drawViews(){
  const {views,layout}=active.frame;
  const pair=views.length===2&&layout!=='wide-tabs';
  graphs.classList.toggle('wide-one',layout==='wide-tabs');
  if(isQuick()){
    tabs.hidden=true;
    graphs.dataset.layout='single';
    graphs.innerHTML=active.frame.quick.graphic;
    return;
  }
  if(!views.some(view=>view.id===active.view)) active.view=views[0].id;
  tabs.hidden=views.length===1;
  tabs.dataset.compactOnly=pair;
  tabs.innerHTML=views.map(({id,label})=>`<button type="button" data-view="${escape(id)}" aria-pressed="${active.view===id}">${escape(label)}</button>`).join('');
  graphs.dataset.layout=pair?'pair':'single';
  graphs.innerHTML=views.map(({id,label,graphic})=>
    `<figure class="bench-graph" data-current="${active.view===id}" aria-label="${escape(label)}">${graphic}</figure>`).join('');
}
function draw(push=false) {
  const frame=active.module.frame(active.state);
  active.frame=frame;
  if(!active.view||(active.view==='quick'&&!frame.quick))active.view=defaultView();
  if(active.view!=='quick'&&!frame.views.some(v=>v.id===active.view))active.view=defaultView();
  const quick=isQuick();
  stage.classList.toggle('bench-quick',quick);
  const visibleControls=quick?frame.controls.filter(c=>c.key==='units'):frame.controls;
  controls.innerHTML=visibleControls.map(controlHtml).join('');
  if(frame.quick&&!quick)active.lastAdvanced=active.view;
  viewMode.hidden=!frame.quick;
  viewMode.textContent=quick?'進階檢視':'回到簡明比較';
  actionBar.hidden=quick;
  drawViews();
  if(quick){
    feedback.innerHTML='<p>'+escape(frame.quick.note)+'</p>';
    exports.replaceChildren();
    share.hidden=true;
    writeUrl(push);
    return;
  }
  const readings=frame.readings?.map(({label,value})=>`<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')??'';
  feedback.innerHTML=(readings?`<dl class="bench-readings">${readings}</dl>`:'')+`<p>${escape(frame.note)}</p>`+(active.id==='hypergraph'?'<p><a href="/principle-explorer-pages/courses/labs/circuit/?lesson=u1-full-adder&amp;tool=net&amp;net=p">到工作台操作可編輯的全加器小例</a></p>':'');
  exports.innerHTML=frame.exports.map(({label,actionLabel},i)=>
    `<button type="button" data-export="${i}" aria-label="${escape(actionLabel??label)}">${escape(label)}</button>`).join('')+
    (frame.acceptImport?'<label>開啟 RAM 專案 JSON <input type="file" accept=".json,application/json" data-ram-project-import></label><span role="status" data-ram-import-status></span>':'');
  share.hidden=false;
  writeUrl(push);
}
async function open(id,useURL){
  const params=new URLSearchParams(location.search);
  const directEdit=useURL&&params.get('lab')==='u2'&&params.get('editor')==='1';
  showEditor(false);
  if(useURL){const dest=oldScanDestination(params)||oldFlowDestination(params)||oldRoutingDestination(params)||oldPlacementDestination(params)||oldAtpgDestination(params)||oldPracticeDestination(params)||schedulingEntry(params);if(dest){location.replace(dest);return;}}
  if(useURL) scope=availableCourses(params.get('course'));
  const entry=useURL?resolveExperimentEntry(scope,id,params):{id,params};
  const config=chooseExperiment(scope,entry.id);
  setNavigation(config);
  const request=++revision;
  active=null;
  controls.replaceChildren();graphs.replaceChildren();exports.replaceChildren();tabs.hidden=true;
  viewMode.hidden=true;stage.classList.remove('bench-quick');actionBar.hidden=false;
  share.hidden=true;
  clearShareMessage();
  feedback.textContent='正在載入實驗…';
  try{
    const module=await config.load();
    if(request!==revision) return;
    if(useURL||!sessions.has(config.id)){
      const direct=useURL&&(!entry.id||config.id===entry.id)?entry.params:new URLSearchParams();
      sessions.set(config.id,{id:config.id,course:config.course,module,state:module.initial(direct),view:directEdit?direct.get('returnView'):direct.get('view')});
    }
    active=sessions.get(config.id);
    if(config.id==='u2'&&active.state.preset!=='lecture'){
      const inline=directEdit?new URLSearchParams(params):seedParams();
      if(![...inline.keys()].some(k=>!['lab','course','editor'].includes(k)))for(const [k,v] of seedParams())inline.set(k,v);
      const basic=!inline.has('example')&&!inline.has('state')&&[null,'add','multiply'].includes(inline.get('mode'));
      showEditor(true);
      if(basic){
        const url=new URL(location.href);url.search='';
        if(scope.length===1)url.searchParams.set('course',scope[0].id);
        url.searchParams.set('lab','u2');
        const state=active.state.value;
        for(const [k,v,def] of [['mode',state.mode,'add'],['units',state.units,1],['op',state.op,'A']])if(v!==def)url.searchParams.set(k,v);
        if(url.href!==location.href)history[useURL?'replaceState':'pushState'](null,'',url);
      }
      openEditor(inline,request,{simple:basic});
    }else draw(!useURL);
  }catch{
    if(request===revision) feedback.innerHTML='<p class="bench-note-error">實驗載入失敗。請重新整理，或切換另一個實驗。</p>';
  }
}
function showEditor(visible){
 editorActive=visible;
 stage.hidden=visible;
 editorHost.hidden=!visible;

}
function editorUrl(){
 const url=new URL(location.pathname,location.origin);
 url.searchParams.set('course','vlsi-design');
 url.searchParams.set('lab','u2');
 url.searchParams.set('editor','1');
 return url;
}
function seedParams(){
 const {mode,units,op,beat}=active.state.value;
 return new URLSearchParams({mode,units,op,beat});
}
async function openEditor(params,request,{simple=false}={}){
 const input=new URLSearchParams(params);
 for(const name of ['lab','course','editor','returnView'])input.delete(name);
 if(simple)input.delete('view');
 const key=String(simple)+input.toString();
 showEditor(true);
 if(editorKey===key&&editorHost.querySelector('.schedule-bench'))return;
 editorKey=key;
 editorHost.textContent='正在載入排程編輯器…';
 try{
  const [resp,{mountScheduleEditor}]=await Promise.all([fetch(editorSource),import('../u2-resource-scheduling/editor/editor.mjs?v=workspace-native-2')]);
  if(!resp.ok)throw Error('editor request');
  const doc=new DOMParser().parseFromString(await resp.text(),'text/html');
  if(request!==revision||editorKey!==key)return;
  const bench=doc.querySelector('.schedule-bench');
  if(!bench)throw Error('editor markup');
  editorHost.replaceChildren(document.importNode(bench,true));
  mountScheduleEditor(editorHost,{params:input,shareBase:editorUrl,simple});
 }catch{
  if(request!==revision||editorKey!==key)return;
  const link=document.createElement('a');const recovery=new URL(editorSource);
  recovery.search=input;recovery.searchParams.set('standalone','1');link.href=recovery;link.textContent='開啟備用排程編輯器';
  editorHost.replaceChildren(document.createTextNode('編輯器未能載入。'),link);
 }
}
function act(element,key,value) {
  if(!active) return;
  active.state=active.module.update(active.state,key,value);
  draw();
  const old=element.matches('[data-view-action]')?`[data-view-action="${CSS.escape(key)}"][data-view-value="${CSS.escape(value)}"]`:element.matches('select')?
    `select[data-key="${CSS.escape(key)}"]`:
    `button[data-key="${CSS.escape(key)}"][data-value="${CSS.escape(value)}"]:not(:disabled)`;
  (document.querySelector(old)??controls.querySelector(`button[data-key="${CSS.escape(key)}"]:not(:disabled)`))?.focus({preventScroll:true});
}
viewMode.addEventListener('click',()=>{
  if(!active?.frame.quick) return;
  active.view=isQuick()?(active.lastAdvanced??'schedule'):'quick';
  draw();
  viewMode.focus({preventScroll:true});
});
picker.addEventListener('change',()=>open(picker.value,false));
u2CasePicker.addEventListener('change',()=>open(u2CasePicker.value,false));
addEventListener('popstate',()=>open(new URLSearchParams(location.search).get('lab'),true));
controls.addEventListener('click',event=>{
  const button=event.target.closest('button[data-key]');
  if(button) act(button,button.dataset.key,button.dataset.value);
});
controls.addEventListener('change',event=>{
  const select=event.target.closest('select[data-key]');
  if(select) act(select,select.dataset.key,select.value);
});
function selectFigureAction(event) {
  const target=event.target.closest('[data-view-action]');
  if(target) act(target,target.dataset.viewAction,target.dataset.viewValue);
}
graphs.addEventListener('click',selectFigureAction);
graphs.addEventListener('keydown',event=>{
  if(!event.target.closest('[data-view-action]')||![' ','Enter'].includes(event.key)) return;
  event.preventDefault();
  selectFigureAction(event);
});
tabs.addEventListener('click',event=>{
  const tab=event.target.closest('[data-view]');
  if(!active||!tab) return;
  active.view=tab.dataset.view;
  if(active.frame.quick)active.lastAdvanced=active.view;
  drawViews();
  writeUrl();
  tabs.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
});
exports.addEventListener('change',async event=>{
 const input=event.target.closest('[data-ram-project-import]');
 if(!input||!active?.frame.acceptImport||!input.files?.[0])return;
 const session=active,prior=session.state;
 try{
  const file=input.files[0];
  if(file.size>4096)throw Error('RAM 專案檔超過大小限制。');
  const loaded=session.module.importProject(await file.text());
  if(active!==session||session.state!==prior||!input.isConnected)return;
  session.state=loaded;draw();
  exports.querySelector('[data-ram-import-status]').textContent='已重開 RAM 專案。';
 }catch(err){
  if(active===session&&input.isConnected)exports.querySelector('[data-ram-import-status]').textContent='未開啟，目前內容不變。'+err.message;
 }finally{input.value='';}
});
exports.addEventListener('click',event=>{
  const button=event.target.closest('[data-export]');
  if(!active||!button) return;
  const file=active.frame.exports[Number(button.dataset.export)];
  const url=URL.createObjectURL(new Blob([file.content(active.view)],{type:file.type??'image/svg+xml'}));
  const link=document.createElement('a');
  link.href=url;link.download=typeof file.name==='function'?file.name(active.view):file.name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
});
if(location.protocol==='file:') share.textContent='複製預覽連結';
share.addEventListener('click',async()=>{
  if(!active) return;
  const href=location.href;
  clearShareMessage();
  let copied=false;
  try{
    await navigator.clipboard.writeText(href);
    copied=true;
  }catch{
    // Browsers that block clipboard access can still select the complete URL.
  }
  if(!active||location.href!==href) return;
  shareMessage.textContent=copied?
    (location.protocol==='file:'?'已複製。此預覽連結限這台裝置。':'已複製目前的實驗狀態連結。'):
    '請複製下方已選取的連結。';
  shareMessage.hidden=false;
  if(!copied){
    shareInput.value=href;
    shareManual.hidden=false;
    shareInput.focus({preventScroll:true});
    shareInput.select();
  }
});
open(new URLSearchParams(location.search).get('lab'),true);
