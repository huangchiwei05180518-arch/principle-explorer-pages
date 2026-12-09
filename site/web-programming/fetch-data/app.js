'use strict';
const run = document.getElementById('run');
const mode = document.getElementById('mode');
const log = document.getElementById('log');
const result = document.getElementById('result');
const status = document.getElementById('status');
const paths = {valid:'activity.json', syntax:'broken.json', shape:'wrong-shape.json', absent:'not-present.json'};
function note(text) { const li=document.createElement('li'); li.textContent=text; log.append(li); }
run.addEventListener('click', async function () {
  if (run.disabled) return;
  run.disabled=true; mode.disabled=true;
  result.textContent=''; log.replaceChildren(); status.textContent='讀取中…';
  const path=paths[mode.value];
  try {
    note('GET ' + path);
    const data=await loadActivity(path,note);
    result.textContent=data.title + '，剩餘 ' + data.seats + ' 席。';
    status.textContent='讀取成功。';
  } catch(error) {
    status.textContent='未能顯示活動，可重新選擇後重試。';
    note(error.message);
  } finally { run.disabled=false; mode.disabled=false; }
});
