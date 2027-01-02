(()=>{'use strict';
const norm=s=>String(s).normalize('NFKC').toLocaleLowerCase().replace(/\s+/gu,' ').trim();
function inScope(metadata,scope){
 if(!scope)return true;
 if(scope.startsWith('course:'))return metadata?.course===scope.slice(7);
 if(scope.startsWith('unit:')){
  const unit=scope.slice(5);
  return metadata?.unit===unit||Boolean(metadata?.units?.includes(unit));
 }
 return metadata?.path?.[0]===scope;
}
const topicType=value=>['article','practice'].includes(value)?value:'';
function inType(kind,type){
 if(type==='practice')return kind==='Lab'||kind==='診斷';
 return type!=='article'||kind==='文章';
}
function rankedTopics(rows,query,scope,type){
 const tokens=query.split(' ').filter(Boolean);
 if(!tokens.length&&type!=='practice')return [];
 const out=[];for(const [url,title,kind,context,sections,aliases=[],metadata] of rows){
  if(!inScope(metadata,scope)||!inType(kind,type))continue;
  if(!tokens.length){
   out.push({url,title,kind,context,metadata,points:-(metadata?.activityOrder??0),sectionIndex:-1});
   continue;
  }
  const name=norm(title),place=norm(context+' '+(metadata?.path?.join(' ')||'')),role=norm(kind==='Lab'?'Lab 實作':kind),slug=norm(url.split(/[\/#]/).filter(Boolean).pop()?.replace(/\.html$/,'').replace(/-/g,' ')||'');
  const score=(primary,base)=>{if(!tokens.every(t=>(primary+' '+place+' '+role).includes(t)))return 0;
   return base+(primary===tokens.join(' ')?24:0)+tokens.reduce((s,t)=>s+(primary.includes(t)?8:0),0)};
  const topic=name.split(/[:：]/u,1)[0];
  let points=score(name,topic===tokens.join(' ')?48:40),heading='',id='',sectionIndex=-1;
  // A course name alone should surface that course, not a random heading on every article.
  if(points&&!tokens.some(t=>name.includes(t)))points=9+(role===tokens.join(' ')?3:0);
  for(const alias of aliases){
   const previous=norm(alias);
   if(tokens.some(t=>previous.includes(t)))points=Math.max(points,score(previous,20));
  }
  for(const [index,[anchor,label,terms=[],assigned=false]] of sections.entries()){
   // Match the vocabulary taught here, but show the heading readers will actually land on.
   for(const candidate of [label,...terms]){
    const k=norm(candidate);if(!tokens.some(t=>k.includes(t)))continue;
    const teachingTerm=assigned||candidate!==label;
    const base=teachingTerm&&tokens.some(t=>k.startsWith(t))?52:24;
    const v=score(k,base);if(v>points){points=v;heading=label;id=anchor;sectionIndex=index}
   }
  }
  if(!points&&tokens.every(t=>slug.split(' ').includes(t)))points=15;
  if(points)out.push({url:url+(id?'#'+encodeURIComponent(id):''),title,kind,context,metadata,heading,points,sectionIndex})}
 return out.sort((a,b)=>b.points-a.points||a.title.length-b.title.length||a.url.localeCompare(b.url,'en'));
}
// 查無結果時才用：常見簡體字，以及本站採用的譯名。右邊的詞都在索引裡。
const traditional=new Map([...'征徵阵陣数數线線图圖论論机機组組离離随隨变變间間维維对對称稱单單电電体體结結构構积積极極发發热熱动動扩擴计計统統码碼递遞归歸树樹边邊点點环環连連无無质質导導级級欧歐费費马馬验驗证證逻邏辑輯测測试試时時处處设設总總应應关關权權输輸网網络絡层層优優贪貪规規划劃压壓缩縮错錯误誤检檢叶葉贝貝标標准準协協颜顏着著为為与與国國余餘类類径徑态態换換据據复複杂雜扫掃链鏈储儲块塊队隊轴軸滤濾视視觉覺编編调調频頻谱譜号號转轉双雙题題']
 .reduce((pairs,letter,index,all)=>index%2?[...pairs,[all[index-1],letter]]:pairs,[]));
const preferredTerms=[['貝葉斯','貝氏'],['中國餘數','中國剩餘'],['概率','機率'],['最小二乘','最小平方'],['協方差','共變異'],['方差','變異數'],['摺積','卷積'],['尤拉','歐拉'],['馬爾可夫','馬可夫'],['馬爾科夫','馬可夫'],['傅里葉','傅立葉'],['哈希','雜湊'],['隊列','佇列'],['晶體管','電晶體'],['數據','資料']];
function localTerms(query){
 const letters=[...query].map(letter=>traditional.get(letter)||letter).join('');
 return norm(preferredTerms.reduce((text,[from,to])=>text.replaceAll(from,to),letters).replace(/(?<=\p{Script=Han})的(?=\p{Script=Han})/gu,' '));
}
function findTopics(rows,input,scope='',type=''){
 const query=norm(input);
 const exact=rankedTopics(rows,query,scope,type);
 if(exact.length||!query)return exact;
 // Accept common pasted separators and compact Chinese/Latin or Chinese/Greek terms after the exact pass.
 const separated=norm(query.replace(/[\/_\p{Pd}、,;:|]+/gu,' ')
  .replace(/([a-z\p{Script=Greek}])(?=\p{Script=Han})|(\p{Script=Han})(?=[a-z\p{Script=Greek}])/gu,'$1$2 '));
 for(const attempt of new Set([separated,localTerms(separated)])){
  if(!attempt||attempt===query)continue;
  const found=rankedTopics(rows,attempt,scope,type);
  if(found.length)return found;
 }
 return exact;
}
function transposedTopic(rows,input,scope,type){
 const query=norm(input);
 if(!/^[a-z]{6,24}$/u.test(query))return '';
 const swaps=new Set();
 for(let i=0;i<query.length-1;i++){
  if(query[i]!==query[i+1])swaps.add(query.slice(0,i)+query[i+1]+query[i]+query.slice(i+2));
 }
 const matches=new Map();
 for(const [,title,kind,,sections,aliases=[],metadata] of rows){
  if(!inScope(metadata,scope)||!inType(kind,type))continue;
  for(const term of [title,...aliases,...sections.flatMap(([,label,terms=[]])=>[label,...terms])]){
   for(const word of term.match(/[a-z]{6,}/giu)||[]){
    const key=norm(word);
    if(swaps.has(key)&&!matches.has(key))matches.set(key,word);
   }
  }
 }
 return matches.size===1?matches.values().next().value:'';
}
const box=document.querySelector('#find-topic');if(!box)return;
const form=box.querySelector('form'),q=box.querySelector('input'),scopes=box.querySelector('#topic-domain'),types=box.querySelector('#topic-type'),msg=box.querySelector('[role=status]'),list=box.querySelector('ol'),more=box.querySelector('[data-more]'),reset=box.querySelector('[data-reset]');let rows,request,items=[],shown=0,rev=0;
const scopeOption=value=>[...scopes.options].find(option=>option.value===value);
const queryParams=new URLSearchParams(location.search);
const origin=scopeOption(queryParams.get('scope'));
const initialScope=origin?.dataset?.returnHref?origin.value:'';
const initialType=topicType(queryParams.get('type'));
scopes.value=initialScope;
types.value=initialType;
const returnLink=box.querySelector('[data-topic-return]');
const suggestions=box.querySelector('[data-topic-suggestions]');
const broaden=box.querySelector('[data-topic-broaden]');
const correction=box.querySelector('[data-topic-correction]');
const hotkey=document.querySelector('[data-topic-hotkey]');
const pageSize=5;
let broadenTo,tryWord='';
if(hotkey&&/Mac|iPhone|iPad/u.test(navigator.platform))hotkey.textContent='⌘ + K';
if(initialScope){
 returnLink.href=origin.dataset.returnHref;
 const unit=initialScope.startsWith('unit:');
 const label=unit?'回原單元目錄':'回原課程';
 returnLink.textContent=label+' · '+origin.textContent.replace(/^本單元 · /u,'');
 returnLink.hidden=false;
}
function saveReturn(value){try{const state={...(history.state||{})};if(value)state.guideFind=value;else delete state.guideFind;history.replaceState(state,'')}catch{}}
function showSuggestions(){suggestions.hidden=Boolean(q.value.trim()||scopes.value||types.value==='practice'||items.length)}
function empty(){
 list.replaceChildren();more.hidden=broaden.hidden=correction.hidden=true;
 items=[];shown=0;broadenTo=null;tryWord='';
}
const scopeLabel=()=>scopes.value&&(scopeOption(scopes.value)?.textContent||scopes.value);
function filterLabel(){
 const type=types.value==='article'?'文章':types.value==='practice'?'Lab 與診斷':'';
 return [scopeLabel(),type].filter(Boolean).join(' · ');
}
function recover(query,scope,type){
 // Suggest a wider search only if this change will produce a result.
 const expansions=[];
 if(scope)expansions.push(['',type,'改搜全部領域']);
 if(query&&type)expansions.push([scope,'','改搜全部類型']);
 if(query&&scope&&type)expansions.push(['','','取消所有篩選']);
 broadenTo=expansions.find(([nextScope,nextType])=>findTopics(rows,query,nextScope,nextType).length);
 broaden.hidden=!broadenTo;
 if(broadenTo)broaden.textContent=broadenTo[2];
 tryWord=transposedTopic(rows,query,scope,type);
 correction.hidden=!tryWord;
 if(tryWord)correction.textContent='試搜 '+tryWord;
}
function moreResults(focus=false){
 const start=shown;
 for(const item of items.slice(start,start+pageSize)){
  const li=document.createElement('li'),link=document.createElement('a');
  const name=document.createElement('strong'),route=document.createElement('small');
  const section=item.heading&&item.heading!==item.title&&item.url.includes('#');
  const kind=document.createElement('small');
  kind.className='topic-result-kind';
  kind.textContent=[item.kind,section?'段落':'',item.metadata?.status].filter(Boolean).join(' · ');
  link.href=item.url;
  name.textContent=section?item.heading:item.title;
  link.append(kind,name);
  if(section){
   const article=document.createElement('span');
   article.className='topic-result-article';
   article.textContent=item.title;
   link.append(article);
  }
  const path=item.metadata?.path||[];
  route.textContent=path.length?[...new Set(path.filter(part=>part!==item.title))].join(' › '):item.context;
  route.className='topic-result-route';
  link.append(route);
  const guidance=item.metadata?.pre||item.metadata?.start;
  if(guidance){
   const note=document.createElement('small');
   note.className='topic-guidance';
   note.textContent=item.metadata.pre?'先備 · '+guidance:guidance;
   link.append(note);
  }
  li.append(link);list.append(li);shown++;
 }
 const remaining=items.length-shown;
 more.hidden=remaining===0;
 if(remaining)more.textContent='再看 '+Math.min(remaining,pageSize)+' 筆';
 const filters=filterLabel();
 if(items.length){
  const count=remaining?'顯示 '+shown+'／'+items.length+' 筆':'找到 '+items.length+' 筆';
  msg.textContent=count+(filters?'（'+filters+'）':'');
 }else if(types.value==='practice'&&!q.value.trim())msg.textContent='「'+scopeLabel()+'」目前沒有 Lab 或診斷。';
 else msg.textContent=filters?'「'+filters+'」沒有相符結果。':'找不到相符主題。可試縮短關鍵詞。';
 showSuggestions();
 if(focus)list.children[start]?.querySelector('a').focus();
}
 const load=()=>request??=fetch('/principle-explorer-pages/topic-index.json',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(a=>rows=a).catch(e=>{request=null;throw e});
 async function update(promptForQuery=false){if(history.state?.guideFind)saveReturn(null);const id=++rev,query=q.value.trim(),scope=scopes.value,type=types.value;empty();showSuggestions();reset.hidden=!query&&scope===initialScope&&type===initialType;if(!query&&type!=='practice'){msg.textContent=promptForQuery?'請輸入課程、文章名稱或關鍵詞。':'';return}msg.textContent='查找中…';
 try{if(!rows)await load();if(id!==rev)return;items=findTopics(rows,query,scope,type);if(!items.length)recover(query,scope,type);moreResults()}catch{if(id===rev)msg.textContent='暫時無法載入索引。可再按搜尋，或從課程目錄選課。'}}
 form.addEventListener('submit',e=>{e.preventDefault();update(true)});q.addEventListener('input',e=>{if(!e.isComposing)update()});q.addEventListener('compositionend',()=>update());scopes.addEventListener('change',()=>update(true));types.addEventListener('change',()=>update(true));more.addEventListener('click',()=>moreResults(true));reset.addEventListener('click',()=>{q.value='';scopes.value=initialScope;types.value=initialType;update();q.focus()});
 broaden.addEventListener('click',()=>{
  if(!broadenTo)return;
  [scopes.value,types.value]=broadenTo;
  update();q.focus({preventScroll:true});
 });
 correction.addEventListener('click',()=>{
  if(!tryWord)return;
  q.value=tryWord;update();q.focus({preventScroll:true});
 });
 suggestions.addEventListener('click',event=>{
  const example=event.target.closest('button[data-topic-example]');
  if(!example)return;
  q.value=example.textContent.trim();
  q.focus({preventScroll:true});
  update();
 });
 function enter(){
  if(location.hash!=='#find-topic')return;
  box.open=true;
  q.focus({preventScroll:true});
  requestAnimationFrame(()=>{
   if(location.hash==='#find-topic'&&box.open&&document.activeElement===q)
    box.scrollIntoView({block:'start',behavior:'instant'});
  });
 }
 const plainKey=event=>!event.defaultPrevented&&!event.isComposing&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey;
 q.addEventListener('keydown',event=>{
  if(!plainKey(event)||event.key!=='ArrowDown')return;
  const first=list.querySelectorAll('a')[0];
  if(first){event.preventDefault();first.focus()}
 });
 list.addEventListener('keydown',event=>{
  if(plainKey(event)&&event.key==='ArrowUp'&&event.target===list.querySelectorAll('a')[0]){
   event.preventDefault();q.focus();
  }
 });
 window.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||event.altKey||event.shiftKey||Boolean(event.ctrlKey)===Boolean(event.metaKey)||event.key.toLowerCase()!=='k')return;
  if(event.target?.closest?.('input,textarea,select,[contenteditable],[role="textbox"]')||document.querySelector('dialog[open]'))return;
  event.preventDefault();
  const menu=document.querySelector('course-shell .ui-menu[open]');
  if(menu)menu.open=false;
  if(location.hash==='#find-topic')enter();else location.hash='#find-topic';
 });
 // Restore the scope and result links from this entry only. The query is transient.
 list.addEventListener('click',e=>{
  const link=e.target.closest('a[href]');
  if(!link||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const picked=link.getAttribute('href');
  saveReturn({urls:items.map(i=>i.url),shown,picked,sections:items.map(i=>i.sectionIndex),scope:scopes.value,type:types.value});
  if(history.state?.guideFind?.picked!==picked)return;
  try{sessionStorage.setItem('principle-lab-search-handoff',JSON.stringify({
   results:history.state.guideFind,from:location.pathname+location.search,expires:Date.now()+30000
  }));}catch{}
 });
 function backItem(url,sectionIndex){
  const path=url.split('#')[0],row=rows.find(r=>r[0]===url)||rows.find(r=>r[0]===path);if(!row)return null;
  const [href,title,kind,context,sections,,metadata]=row;
  const destination=id=>href+(id?'#'+encodeURIComponent(id):'');
  if(!Number.isInteger(sectionIndex)||!sections[sectionIndex]||destination(sections[sectionIndex][0])!==url){
   sectionIndex=url===href?-1:sections.findIndex(([id])=>destination(id)===url);
  }
  if(sectionIndex<0&&url!==href)return null;
  return {url,title,kind,context,metadata,heading:sections[sectionIndex]?.[1]||'',sectionIndex};
 }
 const finderPlace=()=>!location.hash||location.hash==='#find-topic';
 const onHistory=()=>performance.getEntriesByType('navigation')[0]?.type==='back_forward';
 function savedReturn(){const s=history.state?.guideFind;return s&&Array.isArray(s.urls)&&s.urls.includes(s.picked)?s:null}
 let traversed=null;
 async function restore(saved,returnFocus){const ticket=++rev,start=document.activeElement,linkFor=()=>[...list.querySelectorAll('a')].find(a=>a.getAttribute('href')===saved.picked);
  if(!box.open||!linkFor()){try{await load();if(ticket!==rev||!finderPlace())return;
   const scope=scopeOption(saved.scope??saved.domain)?.value??initialScope;
   const type=topicType(saved.type??initialType);
   const kept=saved.urls.map((u,i)=>typeof u==='string'?backItem(u,saved.sections?.[i]):null)
    .filter(item=>item&&inScope(item.metadata,scope)&&inType(item.kind,type));
   if(!kept.length)return;
   box.open=true;scopes.value=scope;types.value=type;empty();items=kept;
   do{moreResults()}while(shown<Math.min(Number(saved.shown)||pageSize,items.length));
   const filters=filterLabel();
   reset.hidden=false;msg.textContent='已還原 '+items.length+' 筆結果'+(filters?'（'+filters+'）':'')+'。輸入關鍵詞即可重新搜尋。';
  }catch{return}}
  // A retained page already has the result nodes. A rebuilt page just created them.
  // Wait through native traversal/scroll restoration; never override a new edit or another fragment.
  if(returnFocus)requestAnimationFrame(()=>{const link=linkFor(),now=document.activeElement;if(ticket!==rev||!finderPlace()||savedReturn()?.picked!==saved.picked||!link||!box.open||(now!==start&&now!==document.body&&now!==link))return;
   link.focus({preventScroll:true});const r=link.getBoundingClientRect(),top=Math.max(0,document.querySelector('course-shell')?.getBoundingClientRect().bottom||0);if(r.top<top||r.bottom>document.documentElement.clientHeight)link.scrollIntoView({block:'center'})})
 }
 function acceptReturn(){
  try{
   const key='principle-lab-search-return';
   const payload=JSON.parse(sessionStorage.getItem(key)||'null');
   sessionStorage.removeItem(key);
   if(payload?.to!==location.pathname+location.search+location.hash||payload.expires<Date.now())return false;
   saveReturn(payload.results);
   return Boolean(savedReturn());
  }catch{return false;}
 }
 const returning=acceptReturn();
 showSuggestions();box.hidden=false;if(!(returning||(onHistory()&&savedReturn()&&finderPlace())))enter();
 window.addEventListener('pageshow',e=>{const s=savedReturn();if(s&&finderPlace())restore(s,returning||e.persisted||onHistory());else if(!s){if(box.open&&(q.value.trim()||types.value==='practice'))update();if(!e.persisted&&!onHistory()&&location.hash==='#find-topic')requestAnimationFrame(()=>{if(document.activeElement===document.body&&!savedReturn())enter()})}});
 // Same-document course results navigate between fragments, without a second pageshow.
 window.addEventListener('popstate',()=>{const s=savedReturn();traversed=s&&finderPlace()?location.href:null;if(traversed)restore(s,true)});
 window.addEventListener('hashchange',e=>{if(e.newURL!==location.href)return;if(traversed!==location.href)enter();traversed=null});
})();
