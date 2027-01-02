// 本機續讀的備份與還原。進度只在這個瀏覽器，沒有任何網路請求。
// 備份含已讀清單與續讀位置；不含練習作答。
const base='/principle-explorer-pages/';
const completedKey='principle-lab-completed-v1',fixedKey='principle-lab-reading-place-v1',recentKey='principle-lab-recent-reading-v1';
const format='principle-explorer-reading-backup',version=1,maxBytes=1_000_000;
const isObject=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const normalize=href=>href.replace(/index\.html$/,'').replace(/\.html$/,'').replace(/\/$/,'');

// 只收本站路徑；以解析後的結果為準，擋掉 .. 與外站。
function sitePath(value){
 if(typeof value!=='string'||value.length>600||!value.startsWith(base))return null;
 const url=new URL(value,'https://site.invalid');
 return url.host==='site.invalid'&&url.pathname.startsWith(base)?url:null;
}
function readPosition(value){
 if(!isObject(value)||!sitePath(value.path)?.hash)return null;
 const position={path:value.path};
 for(const field of ['title','section']){
  if(value[field]===undefined)continue;
  if(typeof value[field]!=='string'||value[field].length>500)return null;
  position[field]=value[field];
 }
 return position;
}
const storedValue=(storage,key)=>{try{return JSON.parse(storage.getItem(key));}catch{return null;}};

export function exportBackup(storage,now=new Date()){
 const completed=storedValue(storage,completedKey),positions={};
 const entries=[['fixed',fixedKey],['recent',recentKey],...Object.keys(storage)
  .filter(key=>key.startsWith(recentKey+'-')).map(key=>['course:'+key.slice(recentKey.length+1),key])];
 for(const [name,key] of entries){
  const position=readPosition(storedValue(storage,key));
  if(position)positions[name]=position;
 }
 return {format,version,exportedAt:now.toISOString(),
  completed:Array.isArray(completed)?[...new Set(completed.filter(sitePath).map(normalize))]:[],positions};
}

// 有一處不合格就整份拒絕，不做部分還原。
export function parseBackup(text){
 let data;
 try{data=JSON.parse(text);}catch{throw new Error('這不是完整的備份檔。');}
 if(!isObject(data)||data.format!==format)throw new Error('這不是本站的閱讀備份。');
 if(data.version!==version)throw new Error('這份備份的版本不支援。');
 if(!Array.isArray(data.completed)||!data.completed.every(sitePath)||!isObject(data.positions))throw new Error('備份內容有誤。');
 const positions=new Map();
 for(const [name,value] of Object.entries(data.positions)){
  const course=name.match(/^course:([a-z0-9-]{1,80})$/)?.[1],position=readPosition(value);
  const key=name==='fixed'?fixedKey:name==='recent'?recentKey:course&&recentKey+'-'+course;
  if(!key||!position)throw new Error('備份內容有誤。');
  positions.set(key,position);
 }
 if(!data.completed.length&&!positions.size)throw new Error('這份備份裡沒有閱讀紀錄。');
 return {completed:data.completed.map(normalize),positions};
}

// 已讀取聯集，續讀位置採用備份。中途寫不進去就全部復原。
export function restoreBackup(storage,backup){
 const current=storedValue(storage,completedKey);
 const before=Array.isArray(current)?current.filter(item=>typeof item==='string').map(normalize):[];
 const completed=new Set([...before,...backup.completed]);
 const changes=[...backup.positions].map(([key,position])=>[key,JSON.stringify(position)]);
 if(backup.completed.length)changes.push([completedKey,JSON.stringify([...completed])]);
 const previous=changes.map(([key])=>[key,storage.getItem(key)]);
 try{for(const [key,value] of changes)storage.setItem(key,value);}
 catch(error){
  for(const [key] of previous)storage.removeItem(key);
  for(const [key,value] of previous)if(value!==null)storage.setItem(key,value);
  throw error;
 }
 return {added:completed.size-new Set(before).size,positions:backup.positions.size};
}

const panel=globalThis.document?.querySelector('[data-reading-backup]');
if(panel){
 const status=panel.querySelector('[data-backup-status]'),file=panel.querySelector('input[type=file]');
 panel.querySelector('[data-backup-export]').addEventListener('click',()=>{
  let backup;
  try{backup=exportBackup(localStorage);}catch{status.textContent='此瀏覽器目前無法讀取閱讀紀錄。';return;}
  const positions=Object.keys(backup.positions).length;
  if(!backup.completed.length&&!positions){status.textContent='目前沒有閱讀紀錄可以備份。';return;}
  const now=new Date(),day=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(part=>String(part).padStart(2,'0')).join('-');
  const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,1)],{type:'application/json'})),link=document.createElement('a');
  link.href=url;link.download='reading-backup-'+day+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),60_000);
  status.textContent='已產生備份：已讀 '+backup.completed.length+' 篇，'+(positions?'含':'沒有')+'續讀位置。';
 });
 panel.querySelector('[data-backup-import]').addEventListener('click',()=>file.click());
 file.addEventListener('change',async()=>{
  const chosen=file.files[0];
  if(!chosen)return;
  let backup;
  try{
   if(chosen.size>maxBytes)throw new Error('檔案太大，不是閱讀備份。');
   backup=parseBackup(await chosen.text());
  }catch(error){
   status.textContent='沒有還原：'+(error.name==='Error'?error.message:'無法讀取這個檔案。')+'現有紀錄沒有變動。';
   return;
  }finally{file.value='';}
  try{
   const {added,positions}=restoreBackup(localStorage,backup);
   // 同一頁的已讀數與續讀連結靠 storage 事件更新；key 為 null 代表全部重讀。
   window.dispatchEvent(new StorageEvent('storage',{key:null}));
   status.textContent='已還原：新增已讀 '+added+' 篇'+(positions?'，續讀位置已改用備份。':'。');
  }catch{status.textContent='沒有還原：此瀏覽器目前無法儲存。現有紀錄沒有變動。';}
 });
 panel.hidden=false;
}
