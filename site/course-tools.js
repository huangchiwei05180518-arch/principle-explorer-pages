(()=>{'use strict';
const make=(tag,text,cls)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x;};
const main=document.querySelector('main');if(!main)return;
// Keep the source table and its header associations in both reading modes.
for(const table of main.querySelectorAll('table[data-reading-rows]')){
 const scroll=table.parentElement, head=table.tHead;
 const columns=head?.rows[0]?.cells;
 const rows=[...table.tBodies].flatMap(body=>[...body.rows]);
 const totals=[...table.tFoot?.rows||[]];
 if(!scroll.matches('.table-scroll')||head?.rows.length!==1||!columns?.length||!rows.length||
    [...columns].some(cell=>!cell.matches('th[scope="col"]')||cell.colSpan!==1||cell.rowSpan!==1)||
    rows.some(row=>row.cells.length!==columns.length||!row.cells[0].matches('th[scope="row"]')||
     [...row.cells].some((cell,index)=>cell.colSpan!==1||cell.rowSpan!==1||(index>0&&!cell.matches('td'))))||
    totals.some(row=>row.cells.length!==2||!row.cells[0].matches('th[scope="row"]')||!row.cells[1].matches('td')))continue;

 const toggle=make('button','欄列對照','reading-table-toggle');
 const mode=make('span','逐列閱讀','reading-table-mode');
 toggle.type='button';
 toggle.setAttribute('aria-pressed','false');
 const title=table.dataset.readingRows;
 toggle.setAttribute('aria-label','欄列對照 · '+title);
 toggle.addEventListener('click',()=>{
  const comparison=scroll.classList.toggle('reading-table-comparison');
  toggle.setAttribute('aria-pressed',String(comparison));
  mode.textContent=comparison?'左右滑動查看':'逐列閱讀';
  scroll.tabIndex=comparison?0:-1;
  if(!comparison)scroll.scrollLeft=0;
 });
 table.setAttribute('role','table');
 for(const group of [head,...table.tBodies])group.setAttribute('role','rowgroup');
 if(table.tFoot){
  table.tFoot.setAttribute('role','rowgroup');
  for(const row of totals){
   row.setAttribute('role','row');
   for(const cell of row.cells)cell.setAttribute('role',cell.tagName==='TH'?'rowheader':'cell');
  }
 }
 head.rows[0].setAttribute('role','row');
 for(const column of columns)column.setAttribute('role','columnheader');
 for(const row of rows){
  row.setAttribute('role','row');
  for(const [index,cell] of [...row.cells].entries()){
   cell.setAttribute('role',index?'cell':'rowheader');
   const label=make('span',null,'reading-table-field');
   label.dataset.label=columns[index].textContent.trim();
   label.setAttribute('aria-hidden','true');
   cell.prepend(label);
  }
 }
 const controls=make('div',null,'reading-table-controls');
 if(!scroll.hasAttribute('aria-label')){
  scroll.setAttribute('role','region');
  scroll.setAttribute('aria-label',title);
 }
 controls.append(mode,toggle);
 scroll.before(controls);
 scroll.classList.add('reading-table-adaptive');
}
if(!main.id)main.id='course-main';const skip=make('a','跳到課程內容','course-skip');skip.href='#'+main.id;document.body.prepend(skip);
for(const input of main.querySelectorAll('#formulaInput,#premises,#conclusion,#source')){const tools=make('div',null,'logic-symbol-tools');tools.setAttribute('aria-label','插入邏輯符號');for(const symbol of ['¬','∧','∨','→','↔','⊤','⊥','(',')']){const b=make('button',symbol);b.type='button';b.setAttribute('aria-label','插入 '+symbol);b.onclick=()=>{const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;input.setRangeText(symbol,start,end,'end');input.focus();input.dispatchEvent(new Event('input',{bubbles:true}));};tools.append(b);}const hint=make('p','輸入提醒：二元式加完整括號，例如 (P → Q)。請用 → 而不是 ->；可按上方符號插入。');hint.className='symbol-hint';input.after(tools,hint);}
const key='principle-lab-reading-place-v1';
const recentKey='principle-lab-recent-reading-v1';
const hub=document.getElementById('hub-paths');
function readBookmark(storageKey=key){
 try{
  const synced=window.readingSync?.readPosition(storageKey);
  const saved=synced===undefined?JSON.parse(localStorage.getItem(storageKey)||'null'):synced;
  if(typeof saved?.path!=='string'||!saved.path.startsWith('/')||saved.path.startsWith('//'))return null;
  const url=new URL(saved.path,location.origin);
  if(url.origin!==location.origin||!url.hash)return null;
  let title=typeof saved.title==='string'?saved.title:'';
  let section=typeof saved.section==='string'?saved.section:'';
  const separator=title.lastIndexOf(' · ');
  // Older bookmarks combined the title and section in one string.
  if(!section&&separator>=0){section=title.slice(separator+3);title=title.slice(0,separator);}
  return {path:url.pathname+url.hash,pathname:url.pathname,hash:url.hash,title,section};
 }catch{return null;}
}
if(hub){
 const slot=main.querySelector('[data-resume-slot]');
 const notice=slot.querySelector('[data-resume-error]');
 const records=[...slot.querySelectorAll('[data-reading-record]')].map(panel=>{
  const fixed=panel.dataset.readingRecord==='fixed';
  const storageKey=fixed?key:recentKey;
  const empty=panel.querySelector('[data-resume-empty]');
  const bookmark=panel.querySelector('[data-resume-bookmark]');
  const link=panel.querySelector('[data-resume-link]');
  const title=panel.querySelector('[data-bookmark-title]');
  const section=panel.querySelector('[data-bookmark-section]');
  panel.querySelector('[data-clear-bookmark]').onclick=()=>{
   try{
    if(fixed||!window.readingSync?.setPosition(null))localStorage.removeItem(storageKey);
    // 各課程頁的「繼續閱讀」另存一份，要一起清掉。
    if(!fixed)for(const item of Object.keys(localStorage))if(item.startsWith(recentKey+'-'))localStorage.removeItem(item);
    refresh();
    empty.focus({preventScroll:true});
    notice.textContent=fixed?'已清除固定續讀位置。':'已清除最近閱讀。';
   }catch{notice.textContent='此瀏覽器目前無法清除這筆位置。';}
  };
  return ()=>{
   const saved=readBookmark(storageKey);
   bookmark.hidden=!saved;
   empty.hidden=Boolean(saved);
   link.href=saved?.path||'#reading-resume';
   title.textContent=saved?.title||'上次讀到的文章';
   section.textContent=saved?.section||'';
   section.hidden=!saved?.section;
  };
 });
 const returning=main.querySelector('[data-home-returning]');
 const shortcut=returning?.querySelector('[data-quick-resume]');
 const shortcutTitle=shortcut?.querySelector('[data-quick-resume-title]');
 const shortcutSection=shortcut?.querySelector('[data-quick-resume-section]');
 const refresh=()=>{
  for(const render of records)render();
  if(shortcut){
   const latest=readBookmark(recentKey);
   const nextLesson=latest&&window.readingSync?.nextUnread(latest.path);
   const resume=nextLesson?{path:nextLesson[0],title:nextLesson[1]}:latest||readBookmark(key);
   returning.hidden=shortcut.hidden=!resume;
   shortcut.href=resume?.path||'#reading-resume';
   shortcutTitle.textContent=resume?.title||'上次讀到的文章';
   shortcutSection.textContent=resume?.section||'';
   shortcutSection.hidden=!resume?.section;
  }
  notice.textContent='';
 };
 refresh();
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 window.addEventListener('storage',e=>{if(e.key===key||e.key===recentKey||e.key==='principle-lab-completed-v1'||e.key===null)refresh()});
}
// Store only a lesson and section. Exercise activity and explicit bookmarks use their own state.
function trackRecent(getPosition,perCourseKey){
 let shown=false,lastSnapshot='',scrollTimer;
 const capture=()=>{
  if(!shown)return;
  try{
   const position=getPosition(),snapshot=JSON.stringify(position);
   if(snapshot===lastSnapshot)return;
   if(!window.readingSync?.setPosition(position,perCourseKey?.slice(recentKey.length+1))){
    if(perCourseKey)localStorage.setItem(perCourseKey,snapshot);
    localStorage.setItem(recentKey,snapshot);
   }
   lastSnapshot=snapshot;
  }catch{}
 };
 const show=()=>{
  if(document.hidden)return;
  shown=true;
  capture();
 };
 window.addEventListener('pageshow',show);
 window.addEventListener('pagehide',capture);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)capture();else show();});
 if(window.readingSyncReady){
  window.addEventListener('scroll',()=>{
   clearTimeout(scrollTimer);
   scrollTimer=setTimeout(capture,650);
  },{passive:true});
  window.readingSyncReady.then(show);
 }else show();
}
const toc=document.querySelector('course-shell .ui-toc');
const courseId=document.body.dataset.courseId;
const courseRecentKey=courseId?recentKey+'-'+courseId:null;
const courseResume=main.querySelector('[data-course-resume]');
if(courseResume&&courseRecentKey){
 const showCourseResume=()=>{
  const position=readBookmark(courseRecentKey);
  courseResume.hidden=!position;
  if(!position)return;
  courseResume.href=position.path;
  courseResume.querySelector('[data-resume-title]').textContent=position.title||'上次讀到的文章';
  courseResume.querySelector('[data-resume-section]').textContent=position.section;
 };
 showCourseResume();
 window.addEventListener('pageshow',showCourseResume);
 window.addEventListener('storage',event=>{if(event.key===courseRecentKey||event.key===null)showCourseResume();});
}
for(const figure of main.querySelectorAll('figure[data-step-figure]')){
 const steps=[...figure.querySelectorAll('[data-step-label]')];
 if(steps.length<2)continue;
 const marks=[...figure.querySelectorAll('[data-step-mark]')];
 const controls=make('div',null,'step-figure-controls');
 controls.setAttribute('role','group');
 controls.setAttribute('aria-label','選擇圖解時點');
 const status=make('div',null,'step-figure-status');
 status.setAttribute('role','status');
 const workspace=figure.hasAttribute('data-step-workspace');
 const sequential=figure.dataset.stepWorkspace==='sequential';
 let current=0;
 const buttons=sequential?[]:steps.map((step,index)=>{
  const button=make('button',step.dataset.stepLabel);
  button.type='button';
  if(figure.id){
   step.id ||= figure.id+'-step-'+(index+1);
   button.setAttribute('aria-controls',step.id);
  }
  button.addEventListener('click',()=>show(index));
  controls.append(button);
  return button;
 });
 const counter=sequential?make('span',null,'step-figure-counter'):null;
 const sequenceButtons=sequential?[['上一步',-1],['下一步',1]].map(([label,direction])=>{
  const button=make('button',label);
  button.type='button';
  button.addEventListener('click',()=>{
   const next=current+direction;
   if(next>=0&&next<steps.length)show(next);
  });
  return button;
 }):[];
 if(sequential){
  controls.setAttribute('aria-label','逐步圖解操作');
  counter.setAttribute('aria-hidden','true');
  controls.append(sequenceButtons[0],counter,sequenceButtons[1]);
 }
 function show(next){
  current=next;
  steps.forEach((step,index)=>{
   if(index===current)step.setAttribute('aria-current','step');
   else step.removeAttribute('aria-current');
   buttons[index]?.setAttribute('aria-pressed',String(index===current));
  });
  if(sequential){
   counter.textContent=(current+1)+' / '+steps.length;
   sequenceButtons[0].setAttribute('aria-disabled',String(current===0));
   sequenceButtons[1].setAttribute('aria-disabled',String(current===steps.length-1));
  }
  for(const mark of marks)mark.toggleAttribute('data-step-active',mark.dataset.stepMark.split(' ').includes(String(current+1)));
  const summary=steps[current].querySelector('[data-step-summary]').textContent.trim();
  status.textContent=sequential?'第 '+(current+1)+' 步，共 '+steps.length+' 步。'+summary:summary;
 }
 const diagram=figure.firstElementChild;
 const caption=figure.querySelector('figcaption');
 if(workspace){
  const side=make('div',null,'step-figure-side');
  side.append(controls,status,steps[0].closest('.step-figure-panels'));
  diagram.after(side);
 }else{
  diagram.before(controls);
  caption.before(status);
 }
 figure.classList.add('is-step-figure');
 show(0);
}
for(const question of main.querySelectorAll('[data-sv-prediction]')){
 const status=question.querySelector('[role=status]');
 if(!status)continue;
 question.addEventListener('change',event=>{
  const choice=event.target;
  if(!choice.matches('input[data-feedback]'))return;
  const correct=choice.hasAttribute('data-correct');
  status.textContent=choice.dataset.feedback;
  status.dataset.correct=String(correct);
  if(correct)question.closest('.wave-opening')?.classList.add('wave-answered');
 });
 question.hidden=false;
}
const entries=toc?[...toc.querySelectorAll(':scope > a[href^="#"]')]:[];
function fragmentTarget(hash){
 try{return document.getElementById(decodeURIComponent(hash.slice(1)));}catch{return null;}
}
const sections=entries.map(link=>fragmentTarget(link.hash)).filter(Boolean);
const sectionTitle=s=>entries.find(l=>decodeURIComponent(l.hash.slice(1))===s.id)?.textContent.trim()||s.id;
function keepSectionVisible(scroller,link){
 if(!link||!scroller.clientHeight||scroller.scrollHeight<=scroller.clientHeight)return;
 const item=link.getBoundingClientRect();
 const top=scroller.getBoundingClientRect().top+scroller.clientTop;
 const height=scroller.clientHeight;
 if(item.top<top+4||item.bottom>top+height-4)
  scroller.scrollTop+=item.top-top-Math.max(4,(height-item.height)/2);
}
// Keep the desktop outline and the existing reader position on the same section list.
function addReadingGuide(){
 let shortcuts=main.querySelector(':scope > .lesson-quick-links');
 const intro=main.querySelector(':scope > .reader-hero,:scope > header,:scope > h1')||main.querySelector('h1');
 const cover=main.querySelector('[data-article-cover]');
 const coverJump=cover?.querySelector('.article-cover-link');

 const rail=make('aside',null,'reader-outline');
 const title=make('p','本篇目錄','reader-outline-title');
 title.id='reader-outline-title';
 const outline=make('nav',null,'reader-outline-sections');
 outline.setAttribute('aria-labelledby',title.id);
 const count=make('p',null,'reader-outline-count');
 const list=make('ol');
 list.setAttribute('role','list');
 const links=sections.map((section,i)=>{
  const link=make('a',sectionTitle(section));
  link.href='#'+encodeURIComponent(section.id);
  if(entries[i]?.classList.contains('ui-toc-subsection'))link.classList.add('reader-outline-subsection');
  const row=make('li');
  row.append(link);
  list.append(row);
  return link;
 });
 outline.append(list);
 rail.append(title,count,outline);

 const menuJumps=make('div',null,'reader-menu-jumps');
 const lab=shortcuts?.querySelector('a');
 const available=selector=>[...main.querySelectorAll(selector)].filter(node=>!node.closest('[hidden],[aria-hidden="true"],dialog'));
 const visual=available('figure[data-reader-visual],table[data-reader-visual]')[0]||
   available('figure')[0]||available('table')[0];
 if(visual){
  if(!visual.id){
   let id='reader-visual',suffix=2;
   while(document.getElementById(id))id='reader-visual-'+suffix++;
   visual.id=id;
  }
  visual.classList.add('ui-anchor');
  visual.setAttribute('data-visual-destination','');
 }
 const selfCheck=available('#worked-check,#completion-check,[data-reader-check][id]')[0];
 const exercise=selfCheck||available('section#practice,section#lab,section#challenge,section#transfer')[0]||
   sections.find(section=>/自我檢查|本課診斷|練習[:：｜]|換你(驗證|試試)/.test(sectionTitle(section)));
 const worked=courseId==='systemverilog'&&available('[data-sv-worked][id]')[0];
 const destinations=worked?[[worked,worked.dataset.svWorked],[exercise,selfCheck?'自我檢查':'練習']]:
   [[visual,visual?.tagName==='TABLE'?'看表格':'看圖解'],[exercise,selfCheck?'自我檢查':'練習']];
 if(worked)destinations.push([visual,visual?.tagName==='TABLE'?'看表格':'看圖解']);
 const linked=new Set();
 for(const [target,label] of destinations){
  if(!target||linked.has(target))continue;
  linked.add(target);
  const hideInIntro=main.hasAttribute('data-hide-intro-table-check-jumps')&&
   ((target===visual&&visual.tagName==='TABLE')||target===selfCheck);
  if(!hideInIntro&&!shortcuts&&intro){
   shortcuts=make('nav',null,'lesson-quick-links');
   const after=cover?.hasAttribute('data-compact-cover')?cover:
    cover&&intro.nextElementSibling===cover&&cover.nextElementSibling?.tagName==='P'
     ?cover.nextElementSibling:intro;
   after.after(shortcuts);
  }
  const jump=make('a',label,'lesson-reading-jump');
  if(target===worked)jump.classList.add('sv-worked-jump');
  jump.href='#'+encodeURIComponent(target.id);
  const compactCoverVisual=target===visual&&cover?.hasAttribute('data-compact-cover')&&coverJump;
  if(!hideInIntro&&!compactCoverVisual&&coverJump?.hash!==jump.hash)shortcuts?.append(jump);
  menuJumps.append(jump.cloneNode(true));
  if(!sections.includes(target)){
   const quick=jump.cloneNode(true);
   quick.className='reader-outline-jump';
   rail.append(quick);
  }
 }
 if(shortcuts&&coverJump&&cover.hasAttribute('data-compact-cover')){
  cover.after(shortcuts);
  shortcuts.classList.add('cv-reading-jumps');
  shortcuts.prepend(coverJump);
 }
 const menuLab=toc.previousElementSibling;
 if(menuLab?.matches('.hardware-practice-jump'))menuJumps.append(menuLab);
 if(menuJumps.childElementCount)toc.append(menuJumps);
 const finishLinks=document.querySelector('.article-finish .ui-next-context');
 let finishExercise;
 if(exercise&&finishLinks){
  finishExercise=make('a',selfCheck?'回本篇自我檢查':'回本篇練習','ui-return');
  finishExercise.href='#'+encodeURIComponent(exercise.id);
  finishLinks.prepend(finishExercise);
 }
 if(lab){
  if(worked)shortcuts.append(lab);
  const action=lab.cloneNode(true);
  action.className='reader-outline-lab';
  rail.append(action);
 }
 shortcuts?.setAttribute('aria-label','本篇閱讀捷徑');
 main.before(rail);

 let previous=-1;
 const update=index=>{
  if(index===previous)return;
  if(previous>=0)links[previous].removeAttribute('aria-current');
  const current=links[index];
  current.setAttribute('aria-current','location');
  count.textContent='第 '+(index+1)+' 節／共 '+links.length+' 節';
  keepSectionVisible(outline,current);
  previous=index;
 };
 return {rail,shortcuts,menuJumps,finishExercise,update};
}

if(!hub&&document.body.classList.contains('course-reader')&&sections.length&&toc){
let active=0;
const menu=toc.closest('.ui-menu'),summary=menu.querySelector(':scope > summary');
const shell=toc.closest('course-shell');
const drawer=menu.querySelector(':scope > .ui-menu-body');
const status=make('span',null,'reader-locator-text');
const caption=make('span',summary.textContent,'reader-menu-caption');
status.id='reader-current-section';
caption.id='reader-toc-label';
drawer.id='reader-toc-panel';
summary.classList.add('reader-section-summary');
summary.setAttribute('aria-labelledby',caption.id);
summary.setAttribute('aria-describedby',status.id);
summary.setAttribute('aria-controls',drawer.id);
summary.replaceChildren(caption,status);
shell.querySelector('.ui-top').append(menu);

const box=make('div',null,'reading-tools');
const actions=make('div',null,'reading-place-actions');
const save=make('button','記住這一節');
const resume=make('a','回固定續讀處','reader-resume-jump');
const notice=make('p',null,'reading-notice');
save.type='button';
notice.setAttribute('role','status');
actions.append(save,resume);
box.append(actions,notice);
const nav=make('nav',null,'reading-jumps');
nav.setAttribute('aria-label','前後段落');
const prev=make('a','上一節'),next=make('a','下一節');
nav.append(prev,next);
entries.forEach(link=>{
 const section=sections.indexOf(fragmentTarget(link.hash));
 if(section>=0){
  link.dataset.sectionNumber=String(section+1);
  link.setAttribute('aria-label','本篇第 '+(section+1)+' 節 · '+link.textContent.trim());
 }
});
const route=pathname=>pathname.replace(/index\.html$/,'').replace(/\.html$/,'').replace(/\/$/,'')||'/';
const refreshResume=()=>{
 const bookmark=readBookmark();
 resume.hidden=!bookmark||route(bookmark.pathname)!==route(location.pathname)||
  !main.contains(fragmentTarget(bookmark.hash));
 if(!resume.hidden)resume.href=bookmark.hash;
};
refreshResume();
window.addEventListener('pageshow',refreshResume);
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)refreshResume();});

// Preserve the active section while the reader operates the sticky menu.
const readingGuide=courseId?addReadingGuide():null;
const drawerHeading=toc.querySelector('.ui-toc-heading')||make('div',null,'ui-toc-heading');
const title=toc.querySelector('h2');
const scopedSearch=drawerHeading.querySelector('.ui-topic-search');
const close=make('button','關閉','reader-drawer-close');
const scroller=make('div',null,'reader-drawer-scroll');
const extras=make('div',null,'reader-drawer-extras');
const footer=make('div',null,'reader-drawer-footer');
title.id='reader-toc-heading';
title.textContent='跳到段落';
toc.setAttribute('role','navigation');
toc.setAttribute('aria-labelledby',title.id);
close.type='button';
close.setAttribute('aria-label','關閉目錄');
close.addEventListener('click',()=>{
 menu.open=false;
 summary.focus({preventScroll:true});
});
if(readingGuide?.menuJumps.childElementCount)extras.append(readingGuide.menuJumps);
if(scopedSearch)extras.append(scopedSearch);
if(extras.childElementCount)toc.after(extras);
drawerHeading.replaceChildren(title,close);
drawerHeading.classList.add('reader-drawer-heading');
scroller.append(...drawer.children);
footer.append(nav,box);
drawer.classList.add('reader-drawer');
drawer.append(drawerHeading,scroller,footer);

let keyboardMenu=false;
summary.addEventListener('click',event=>{
 if(!menu.open)keyboardMenu=event.detail===0;
});
menu.addEventListener('toggle',()=>{
 if(menu.open){
  keepSectionVisible(scroller,currentEntry);
  if(keyboardMenu&&document.activeElement===summary)currentEntry?.focus({preventScroll:true});
 }
 keyboardMenu=false;
});
let usingMenu=false,explicitSection=false,sectionEpoch=0;
let currentEntry;
const paint=()=>{
 const s=sections[active];
 status.textContent=sectionTitle(s);
 for(const [link,index] of [[prev,active-1],[next,active+1]]){
  link.hidden=index<0||index>=sections.length;
  if(!link.hidden)link.href='#'+sections[index].id;
 }
 const entry=entries.find(link=>fragmentTarget(link.hash)===s);
 if(entry!==currentEntry){
  currentEntry?.removeAttribute('aria-current');
  entry?.setAttribute('aria-current','location');
  currentEntry=entry;
  if(menu.open)keepSectionVisible(scroller,entry);
 }
 readingGuide?.update(active);
};
const update=()=>{
 if(explicitSection||menu&&(menu.open||usingMenu))return;
 active=0;
 const edge=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
 sections.forEach((section,i)=>{
  if(section.getBoundingClientRect().top<edge+28)active=i;
 });
 // A short final section can be fully visible without reaching the reading line.
 const page=document.scrollingElement;
 if(readingGuide&&page?.scrollTop>0&&page.scrollHeight-page.clientHeight-page.scrollTop<=2)
  active=sections.length-1;
 paint();
};
// A native same-document history move is authoritative even if Escape kept focus on the sticky summary.
const selectIndex=i=>{if(i<0)return;sectionEpoch++;explicitSection=true;active=i;paint()};
const enclosingIndex=target=>sections.findLastIndex(part=>part.contains(target)||(part.compareDocumentPosition(target)&4));
const selectSection=hash=>{
 const target=fragmentTarget(hash);
 if(!target||!main.contains(target))return;
 const index=sections.indexOf(target);
 selectIndex(index>=0?index:enclosingIndex(target));
};
function alignPassage(target){
 const visualFrame=target.matches('table[data-visual-destination]')&&target.closest('.table-scroll,.table-wrap');
 const clearance=Math.max(parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0,shell.getBoundingClientRect().bottom+12);
 window.scrollBy({top:(visualFrame||target).getBoundingClientRect().top-clearance,behavior:'instant'});
}
function revealVisual(target){
 if(!target?.hasAttribute('data-visual-destination'))return false;
 const panels=[];
 for(let parent=target.parentElement;parent&&parent!==main;parent=parent.parentElement)
  if(parent.matches('details:not([open])'))panels.unshift(parent);
 for(const panel of panels)panel.open=true;
 return panels.length>0;
}
if(readingGuide){
 const jump=e=>{
  const link=e.target.closest('a[href^="#"]');
  if(!link||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const target=fragmentTarget(link.hash);
  if(!target||!main.contains(target))return;

  revealVisual(target);
  selectSection(link.hash);
  requestAnimationFrame(()=>{
   if(e.defaultPrevented||location.hash!==link.hash)return;
   const heading=target.matches('section,article')
    ? target.querySelector('h2,h3')
    : null;
   const focus=heading||target;
   if(!focus.hasAttribute('tabindex')){
    focus.tabIndex=-1;
    focus.addEventListener('blur',()=>focus.removeAttribute('tabindex'),{once:true});
   }
   focus.focus({preventScroll:true});
   alignPassage(target);
  });
 };
 readingGuide.rail.addEventListener('click',jump);
 readingGuide.shortcuts?.addEventListener('click',jump);
 readingGuide.finishExercise?.addEventListener('click',jump);
 // Run after the shared shell closes the mobile menu and handles the native anchor.
 shell.addEventListener('click',e=>{
  if(readingGuide.menuJumps.contains(e.target))jump(e);
 });
}
// Clicking or keyboard-activating a native lesson control is evidence of the section actually in use.
// For flat articles whose TOC anchors are headings, choose the last preceding registered heading.
main.addEventListener('click',e=>{
 const control=e.target.closest('button,summary');if(!control||!main.contains(control))return;
 selectIndex(enclosingIndex(control));
},{capture:true});
window.addEventListener('hashchange',()=>selectSection(location.hash));
window.addEventListener('hashchange',()=>{
 const target=fragmentTarget(location.hash);
 if(revealVisual(target))alignPassage(target);
});
if(menu){
 menu.addEventListener('focusin',()=>{usingMenu=true});
 menu.addEventListener('pointerdown',()=>{usingMenu=true},{capture:true});
 menu.addEventListener('focusout',e=>{if(!menu.contains(e.relatedTarget))usingMenu=false});
 menu.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');if(!link||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const href=link.getAttribute('href');
  if(link!==prev&&link!==next&&link!==resume){selectSection(href);return;}
  // Keep this mutable anchor stable until the browser performs its own navigation.
  const index=sections.indexOf(fragmentTarget(href));
  if(index<0)return;
  const epoch=++sectionEpoch;explicitSection=true;
  requestAnimationFrame(()=>{
   const target=sections[index];
   let sameTarget;try{sameTarget=decodeURIComponent(location.hash.slice(1))===target.id}catch{return}
   if(!sameTarget||!explicitSection||sectionEpoch!==epoch&&(sectionEpoch!==epoch+1||active!==index))return;
   // A repeated hash has no hashchange. A closed sticky menu can interrupt smooth scrolling.
   if(sectionEpoch===epoch)selectIndex(index);
   target.scrollIntoView({block:'start',behavior:'instant'});
  });
 },{capture:true});
 const readerIntent=e=>{if(menu.open||menu.contains(e.target)&&e.type==='pointerdown')return;usingMenu=false;explicitSection=false;};
 for(const type of ['wheel','touchmove','pointerdown'])document.addEventListener(type,readerIntent,{capture:true,passive:true});
 document.addEventListener('keydown',e=>{if(['PageDown','PageUp','Home','End','ArrowUp','ArrowDown','Tab',' '].includes(e.key)&&!(e.key===' '&&menu.contains(e.target)))readerIntent(e)},{capture:true});
}
let queued=false;window.addEventListener('scroll',()=>{if(!queued){queued=true;const epoch=sectionEpoch;requestAnimationFrame(()=>{queued=false;if(epoch===sectionEpoch)update();});}},{passive:true});
update();
selectSection(location.hash);
const entryHash=location.hash,entryEpoch=sectionEpoch;
if(entryHash&&explicitSection)window.addEventListener('pageshow',event=>{
 if(event.persisted||!explicitSection||sectionEpoch!==entryEpoch||location.hash!==entryHash||
    performance.getEntriesByType('navigation')[0]?.type==='back_forward')return;
 const target=fragmentTarget(entryHash);
 revealVisual(target);
 if(target?.getClientRects().length)alignPassage(target);
},{once:true});
const currentPosition=()=>{
 const s=sections[active];
 const title=main.querySelector('h1')?.textContent.trim()||document.title;
 return {path:location.pathname+'#'+s.id,title,section:sectionTitle(s)};
};
save.onclick=()=>{
 let message;
 try{
  localStorage.setItem(key,JSON.stringify(currentPosition()));
  refreshResume();
  message='已記住這一節，可從首頁續讀。';
 }catch{
  message='瀏覽器目前無法儲存，可用書籤保留這一頁。';
 }
 notice.textContent=message;
};
if(!window.readingSyncReady||document.body.classList.contains('course-reader'))
 trackRecent(currentPosition,courseRecentKey);
}
// Figure enlargement keeps the original SVG relationships and caption.
const figures=[...main.querySelectorAll('figure:not([data-math-steps]) svg')];if(!figures.length)return;
const dialog=make('dialog',null,'figure-dialog');
if(typeof dialog.showModal!=='function')return;
const top=make('div',null,'figure-dialog-top'),heading=make('h2','圖解檢視');
const close=make('button','關閉'),minus=make('button','−'),plus=make('button','＋');
const fit=make('button','看全圖'),detail=make('button','看細節'),scaleLabel=make('span');
const area=make('div',null,'figure-zoom-area'),caption=make('p',null,'figure-zoom-caption');
const hint=make('p','滑動或拖曳圖面可移動。鍵盤可用方向鍵。','figure-zoom-hint');
heading.id='figure-dialog-heading';
caption.tabIndex=0;
dialog.setAttribute('aria-labelledby',heading.id);
area.tabIndex=0;
area.setAttribute('role','region');
area.setAttribute('aria-label','圖解內容');
hint.id='figure-zoom-help';
scaleLabel.setAttribute('role','status');
minus.setAttribute('aria-label','縮小');
plus.setAttribute('aria-label','放大');
for(const button of [close,minus,plus,fit,detail])button.type='button';
const zoomControls=make('div',null,'figure-zoom-controls');
zoomControls.setAttribute('role','group');
zoomControls.setAttribute('aria-label','圖解倍率');
zoomControls.append(fit,detail,minus,plus,scaleLabel);
top.append(heading,close,zoomControls);
dialog.append(top,area,hint,caption);
document.body.append(dialog);

let origin=null,sourceBounds=null,copy=null,scale=1,whole=600,detailScale=2;
const canPan=()=>area.scrollWidth>area.clientWidth+1||area.scrollHeight>area.clientHeight+1;
function applyZoom(next,center=true){
 const before=copy.getBoundingClientRect(),frame=area.getBoundingClientRect();
 const centerX=frame.left+area.clientWidth/2,centerY=frame.top+area.clientHeight/2;
 const x=(centerX-before.left)/(before.width||1),y=(centerY-before.top)/(before.height||1);
 scale=Math.max(1,Math.min(4,next));
 copy.style.width=Math.max(1,Math.floor(whole*scale))+'px';
 copy.style.height='auto';
 scaleLabel.textContent=scale===1?'全圖':'全圖的 '+Math.round(scale*100)+'%';
 minus.disabled=scale<=1;
 plus.disabled=scale>=4;
 if(scale===1||!center){
  area.scrollTop=area.scrollLeft=0;
 }else{
  const after=copy.getBoundingClientRect();
  area.scrollLeft+=after.left+x*after.width-centerX;
  area.scrollTop+=after.top+y*after.height-centerY;
 }
 const overflow=canPan();
 hint.hidden=!overflow;
 area.classList.toggle('figure-can-pan',overflow);
 if(overflow)area.setAttribute('aria-describedby',hint.id);
 else area.removeAttribute('aria-describedby');
}
function fitWidth(){
 const cs=getComputedStyle(area),vb=copy.viewBox.baseVal;
 const ratio=vb.width>0&&vb.height>0?vb.height/vb.width:sourceBounds.height/sourceBounds.width||1;
 const width=area.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-2;
 const frameHeight=cs.maxHeight==='none'?area.clientHeight:(parseFloat(cs.maxHeight)||window.innerHeight*.55);
 const height=frameHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-4;
 return Math.max(1,Math.min(900,width,height/ratio));
}
function smallestLabelAtFit(){
 const factor=whole/(copy.viewBox.baseVal.width||sourceBounds.width||whole);
 const labels=[...copy.querySelectorAll('text')].map(label=>parseFloat(label.style.fontSize)).filter(size=>size>0);
 return Math.min(...labels)*factor;
}
function setDetailScale(labelSize){
 detailScale=Math.min(4,Math.max(1.75,Math.ceil(14/labelSize*4)/4));
}
minus.onclick=()=>applyZoom(scale-.25);
plus.onclick=()=>applyZoom(scale+.25);
fit.onclick=()=>applyZoom(1,false);
detail.onclick=()=>applyZoom(detailScale,false);
window.addEventListener('resize',()=>{
 if(!dialog.open||!copy)return;
 whole=fitWidth();
 setDetailScale(smallestLabelAtFit());
 applyZoom(scale);
});

let pan=null;
area.addEventListener('pointerdown',event=>{
 if(event.pointerType!=='mouse'||event.button!==0||!canPan()||!copy?.contains(event.target)||event.target.closest('a'))return;
 pan={x:event.clientX+area.scrollLeft,y:event.clientY+area.scrollTop,id:event.pointerId};
 area.setPointerCapture(event.pointerId);
 area.classList.add('figure-panning');
 area.focus({preventScroll:true});
 event.preventDefault();
});
area.addEventListener('pointermove',event=>{
 if(event.pointerId!==pan?.id)return;
 area.scrollLeft=pan.x-event.clientX;
 area.scrollTop=pan.y-event.clientY;
});
function stopPan(){pan=null;area.classList.remove('figure-panning');}
area.addEventListener('lostpointercapture',stopPan);
close.onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{
 document.body.classList.remove('figure-dialog-open');
 stopPan();
 area.replaceChildren();
 copy=null;
 origin?.focus({preventScroll:true});
});
let cloneSerial=0;
function namespaceSvg(svg){
  const nodes=[svg,...svg.querySelectorAll('*')],ids=new Map();
  const prefix='reader-zoom-'+(++cloneSerial)+'-';
  nodes.forEach((el,i)=>{if(el.id){ids.set(el.id,prefix+i);el.id=prefix+i;}});
  const referenced=value=>{
    if(value.startsWith('#'))return ids.get(value.slice(1));
    try{const u=new URL(value,location.href);
      return u.origin===location.origin&&u.pathname===location.pathname&&u.search===location.search?ids.get(u.hash.slice(1)):undefined;
    }catch{return undefined;}
  };
  for(const node of nodes)for(const attr of node.attributes){
    if(attr.name==='id')continue;
    if(attr.localName==='href'){
      const id=referenced(attr.value);if(id)attr.value='#'+id;
    }else if(['aria-labelledby','aria-describedby'].includes(attr.name)){
      attr.value=attr.value.replace(/\S+/g,key=>ids.get(key)||key);
    }else{
      attr.value=attr.value.replace(/url\(\s*["']?([^"'\s)]+)["']?\s*\)/g,(url,value)=>{
        const id=referenced(value);return id?'url(#'+id+')':url;
      });
    }
  }
}
const figureTools=new Map();
for(const svg of figures){
 const box=svg.closest('figure');
 let tools=figureTools.get(box);
 if(!tools){
  tools=make('div',null,'figure-actions');
  const side=box.querySelector(':scope > .step-figure-side');
  if(side)side.append(tools);
  else if(box.hasAttribute('data-step-figure'))box.append(tools);
  else box.prepend(tools);
  figureTools.set(box,tools);
 }
 const count=box.querySelectorAll('svg').length,index=tools.childElementCount+1;
 const button=make('button',count===1?'放大圖解':'放大圖 '+index,'figure-expand');
 const name=svg.getAttribute('aria-label')||svg.querySelector('title')?.textContent.trim();
 if(name)button.setAttribute('aria-label',button.textContent+' · '+name);
 button.type='button';
 tools.append(button);
 button.onclick=()=>{
  origin=button;
  sourceBounds=svg.getBoundingClientRect();
  copy=svg.cloneNode(true);
  const sourceEls=[svg,...svg.querySelectorAll('*')],copyEls=[copy,...copy.querySelectorAll('*')];
  sourceEls.forEach((node,i)=>{
   const style=getComputedStyle(node);
   for(const prop of ['fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','font-size','font-family','font-weight','text-anchor','paint-order'])
    copyEls[i].style.setProperty(prop,style.getPropertyValue(prop));
  });
  namespaceSvg(copy);
  if(!copy.hasAttribute('aria-labelledby'))copy.setAttribute('aria-label',name||'課程圖解');
  copy.style.maxWidth='none';
  copy.style.maxHeight='none';
  area.replaceChildren(copy);
  caption.textContent=box.querySelector('figcaption')?.textContent.trim()||'';
  heading.textContent=name||'圖解檢視';
  dialog.showModal();
  document.body.classList.add('figure-dialog-open');
  dialog.scrollTop=0;
  whole=fitWidth();
  const labelSize=smallestLabelAtFit();
  setDetailScale(labelSize);
  const startWithDetail=matchMedia('(max-width: 35rem) and (min-height: 421px)').matches&&labelSize<12;
  applyZoom(startWithDetail?detailScale:1,false);
  close.focus({preventScroll:true});
 };
}
})();
