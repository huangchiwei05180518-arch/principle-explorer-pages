(()=>{'use strict';
const root=document.getElementById('hub-paths');if(!root)return;
const top=document.querySelector('course-shell .ui-menu');
if(top){
 const nav=document.createElement('nav');
 nav.className='home-shortcuts';
 nav.setAttribute('aria-label','首頁捷徑');
 for(const [label,href] of [['搜尋','#find-topic']]){
  const link=document.createElement('a');
  link.textContent=label;link.href=href;nav.append(link);
 }
 const search=nav.querySelector('a[href="#find-topic"]');
 search.addEventListener('click',event=>{
  if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const finder=document.getElementById('find-topic');
  if(!finder||finder.hidden)return;
  event.stopPropagation();
  top.open=false;finder.open=true;
  finder.querySelector('input').focus({preventScroll:true});
 });
 top.before(nav);
}
const filter=document.querySelector('[data-course-domain]');
const shelves=[...root.querySelectorAll(':scope > .hub-track')];
const coverLabels={
 'materials-foundations':'琥珀與淺藍的立方晶體',
 'materials-thermodynamics':'坩堝裡的固態金屬與熔融界面',
 'discrete-math':'球與連桿構成的圖',
 'combinatorics':'同樣三東三北，兩條路走到同一個終點，只有一條越過對角線',
 'probability':'四個時槽中，第三格收到第一個封包',
 'stochastic-processes':'兩個封包到達點令累積計數升到二',
 'graph-theory':'兩個三角形共用中庭 C，四條步道都在 C 接合',
 'number-theory':'整數格點與穿過格點的射線',
 'linear-algebra':'兩個方向不同的方格座標平面',
 'statistics':'觀測點聚成一條分布',
 'information-theory':'傳輸前後的兩列訊號',
 'coding-theory':'位元的檢查網路',
 'systemverilog':'晶片上的數位時脈波形',
 'uvm':'探棒、待測晶片與兩列對齊的訊號',
 'web-programming':'分層透明板上的網頁結構',
 'algorithms':'圖上的節點與一條路徑',
 'computer-vision':'像素化影像與對應的邊緣',
 'vlsi-design':'晶片平面配置與金屬繞線',
 'vlsi-test':'以掃描鏈串接四個正反器的測試示意',
 'digital-integrated-circuits':'晶片與互為反相的數位波形',
};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const make=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls});

for(const section of shelves){
 const heading=section.querySelector(':scope > h2');
 const name=heading.textContent;
 const bar=make('header','domain-titlebar');
 const track=make('div','course-shelf');
 track.id=section.id+'-courses';
 track.tabIndex=0;
 track.setAttribute('role','group');
 track.setAttribute('aria-label',name+'課程，可左右瀏覽');
 const controls=make('div','shelf-controls');
 const step=(direction,label,glyph)=>{
  const button=make('button','shelf-arrow');
  button.type='button';button.textContent=glyph;
  button.setAttribute('aria-label',name+'，'+label);
  button.setAttribute('aria-controls',track.id);
  button.addEventListener('click',()=>slide(direction));
  controls.append(button);
  return button;
 };
 const slide=direction=>{
  const items=[...track.children],left=track.getBoundingClientRect().left+3;
  const first=items.findIndex(item=>item.getBoundingClientRect().left>=left-8);
  const index=first<0?items.length-1:first;
  const target=items[Math.max(0,Math.min(items.length-1,index+direction))];
  if(target)track.scrollBy({left:target.getBoundingClientRect().left-left,behavior:reduced.matches?'instant':'smooth'});
 };
 const prev=step(-1,'上一門課程','←'),next=step(1,'下一門課程','→');
 const refresh=()=>{
  const available=track.clientWidth&&track.scrollWidth>track.clientWidth+3;
  controls.hidden=!available;
  prev.disabled=track.scrollLeft<4;
  next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-4;
 };
 track.addEventListener('scroll',refresh,{passive:true});
 track.addEventListener('keydown',event=>{
  if(event.target!==track||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();slide(event.key==='ArrowRight'?1:-1);
 });
 heading.before(bar);bar.append(heading,controls);bar.after(track);

 for(const course of section.querySelectorAll(':scope > .hub-course')){
  const cover=make('div','course-cover');
  const label=coverLabels[course.id];
  if(label){
   const image=document.createElement('img');
   const illustratedCovers={
    'combinatorics':'/principle-explorer-pages/mathematics/combinatorics/previews/home-paths.svg',
    'probability':'/principle-explorer-pages/mathematics/probability/home-arrival.svg',
    'stochastic-processes':'/principle-explorer-pages/mathematics/stochastic-processes/home-arrivals.svg',
    'graph-theory':'/principle-explorer-pages/mathematics/graph-theory/previews/home-cuts.svg',
    'modern-cryptography':'/principle-explorer-pages/mathematics/modern-cryptography/previews/home.svg',
    'computer-vision':'/principle-explorer-pages/computer-vision/previews/home-cover.svg',
   };
   image.src=illustratedCovers[course.id]||'/principle-explorer-pages/courses/media/covers/'+course.id+'.webp';
   image.alt=label;image.loading='lazy';image.decoding='async';
   image.addEventListener('error',()=>image.remove(),{once:true});
   cover.append(image);
  }
  course.prepend(cover);
  track.append(course);
  const cards=course.querySelector(':scope > [data-directory="units"]');
  if(!cards?.children.length)continue;
  const fold=document.createElement('details'),summary=document.createElement('summary');
  fold.className='unit-disclosure';
  const unitCount=cards.children.length;
  summary.textContent='看 '+unitCount+' 個單元';
  const body=document.createElement('div');
  body.className='unit-disclosure-body';
  const title=course.querySelector('h3');
  const coursePage=title.querySelector('a');
  const courseName=coursePage?.textContent||title.textContent;
  summary.setAttribute('aria-label',courseName+'，看 '+unitCount+' 個單元');
  cards.before(fold);fold.append(summary,body);body.append(cards);
 }
 const note=section.querySelector(':scope > .hub-note');
 if(note){
  const details=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='規劃中的課程';details.className='future-plans';
  note.before(details);details.append(summary,note);
 }
 if('ResizeObserver' in window)new ResizeObserver(refresh).observe(track);
 else window.addEventListener('resize',refresh);
 refresh();
}

function chooseDomain(id='all'){
 for(const shelf of shelves)shelf.hidden=id!=='all'&&shelf.id!==id;
 for(const link of filter?.querySelectorAll('a')||[]){
  if(link.dataset.domain===id)link.setAttribute('aria-current','true');
  else link.removeAttribute('aria-current');
 }
}

filter?.addEventListener('click',event=>{
 const link=event.target.closest('a[data-domain]');
 if(!link||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(location.hash!==link.hash)history.pushState(null,'',link.hash);
 chooseDomain(link.dataset.domain);
});

function revealHomeAnchor(){
 let id;
 try{id=decodeURIComponent(location.hash.slice(1))}catch{return}
 if(!id){chooseDomain();return;}
 const target=document.getElementById(id);
 if(!target)return;
 const shelf=target.closest('.hub-track');
 const selecting=id==='directory-title'||id==='explore-domains';
 const wasHidden=shelf?.hidden;
 if(shelf||selecting)chooseDomain(shelf?.id||'all');
 if(shelf===target&&filter){
  requestAnimationFrame(()=>filter.closest('header').scrollIntoView({block:'start',behavior:'instant'}));
  return;
 }
 const course=target.closest('.hub-course'),units=course?.querySelector('.unit-disclosure');
 const outer=target.closest('.home-fold,.home-resume-options');
 const wasClosed=outer&&!outer.open;
 if(outer)outer.open=true;
 if(units)units.open=true;
 if(wasClosed||wasHidden||units){
  requestAnimationFrame(()=>target.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'}));
 }
}
revealHomeAnchor();
window.addEventListener('hashchange',revealHomeAnchor);
document.addEventListener('click',event=>{
 const link=event.target.closest('a[href^="#"]');
 if(link?.hash===location.hash&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)revealHomeAnchor();
},{capture:true});
})();
