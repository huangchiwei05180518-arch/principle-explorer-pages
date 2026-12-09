'use strict';
const note=document.getElementById('note');
const target=document.getElementById('target');
const packed=document.getElementById('packed');
const status=document.getElementById('status');
const warning=document.getElementById('warning');
let dirty=false;
function edited(){dirty=true;status.textContent='畫面已修改，尚未儲存。';}
note.addEventListener('input',edited); target.addEventListener('input',edited); packed.addEventListener('change',edited);
function restore(ask) {
  if(ask && dirty && !window.confirm('放棄目前未儲存修改，重新讀取這個範例的草稿？')) return;
  try {
    const raw=window.localStorage.getItem(DRAFT_KEY);
    const data=decodeDraft(raw);
    const migrated=data!==null && JSON.parse(raw).version===1;
    if(data===null){note.value='';packed.checked=false;target.value='';status.textContent='此瀏覽器沒有這個範例的儲存草稿。';}
    else {note.value=data.note;packed.checked=data.packed;target.value=data.target;status.textContent=migrated?'舊版草稿已轉換到畫面，尚未儲存；原儲存仍是版本1。按儲存才寫成版本2。':'已從此瀏覽器還原。';}
    dirty=migrated;warning.textContent='';
  }catch(error){warning.textContent='讀取或格式檢查失敗；原儲存資料未刪除，畫面可繼續編輯。若要取代，請明確按儲存。';}
}
document.getElementById('save').addEventListener('click',function(){
  try {
    const raw=encodeDraft(note.value,packed.checked,target.value);
    window.localStorage.setItem(DRAFT_KEY,raw);
    dirty=false;status.textContent='已儲存在這個瀏覽器，不是雲端備份。';warning.textContent='';
  }catch(error){warning.textContent='儲存失敗，畫面內容尚未寫入；請先複製保留，勿直接關閉。';}
});
document.getElementById('restore').addEventListener('click',function(){restore(true);});
document.getElementById('remove').addEventListener('click',function(){
  if(!window.confirm('只刪除此範例的儲存草稿？畫面文字會保留，其他課程資料不變。')) return;
  try {window.localStorage.removeItem(DRAFT_KEY);dirty=true;status.textContent='已刪除此範例的儲存草稿；畫面仍在，尚未儲存。';warning.textContent='';}
  catch(error){warning.textContent='刪除失敗，不能宣稱草稿已清除。';}
});
window.addEventListener('storage',function(event){
  if(event.key===DRAFT_KEY || event.key===null) warning.textContent='其他分頁可能修改了儲存資料。此頁未自動覆蓋；還原前先保留未存文字。';
});
restore(false);
