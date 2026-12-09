'use strict';
const status = document.getElementById('status');
const result = document.getElementById('result');
const log = document.getElementById('log');
const cancel = document.getElementById('cancel');
let current = null;
let version = 0;
function note(message) { const li=document.createElement('li'); li.textContent=message; log.append(li); }
const paths={valid:'activity.json',syntax:'broken.json',shape:'wrong-shape.json',absent:'not-present.json'};
async function begin(waitMs) {
  const path=paths[document.getElementById('mode').value];
  version = version + 1;
  const mine = version;
  if (current !== null) { current.reason='replaced'; current.controller.abort(); }
  const job = {controller:new AbortController(),reason:''};
  current=job; cancel.disabled=false; result.textContent='';
  status.textContent='第 ' + mine + ' 次等待中。';
  note('開始第 ' + mine + ' 次：教學延遲 ' + waitMs + ' ms，之後讀 ' + path);
  const deadline=setTimeout(function () { job.reason='timeout'; job.controller.abort(); },2000);
  try {
    const data=await readActivity(job.controller.signal,waitMs,path);
    if (mine !== version || job.controller.signal.aborted) return;
    result.textContent=data.title + '，剩餘 ' + data.seats + ' 席。';
    status.textContent='第 ' + mine + ' 次完成。';
  } catch (error) {
    if (mine !== version) { note('第 ' + mine + ' 次已過期，不改畫面。'); return; }
    if (job.reason === 'timeout') status.textContent='等待超過設定期限，請手動重試。';
    else if (job.reason === 'user') status.textContent='已取消，可重新讀取。';
    else status.textContent='讀取失敗：' + error.message;
  } finally {
    clearTimeout(deadline);
    if (mine === version) { current=null; cancel.disabled=true; }
  }
}
document.getElementById('fast').addEventListener('click',function(){begin(400);});
document.getElementById('slow').addEventListener('click',function(){begin(4000);});
cancel.addEventListener('click',function(){
  if(current!==null){current.reason='user'; current.controller.abort();}
});
