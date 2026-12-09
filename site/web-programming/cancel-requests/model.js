'use strict';
// 教學延遲，不是網路測速。取消時清除timer與listener。
function delay(ms, signal) {
  return new Promise(function (resolve, reject) {
    if (signal.aborted) { reject(new Error('cancelled')); return; }
    const timer = setTimeout(function () {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    function stop() {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
      reject(new Error('cancelled'));
    }
    signal.addEventListener('abort', stop, {once:true});
  });
}
async function readActivity(signal, waitMs) {
  await delay(waitMs, signal);
  const response = await fetch('activity.json', {mode:'same-origin',signal:signal});
  if (response.ok === false) throw new Error('HTTP ' + response.status);
  const data = await response.json();
  if (data === null || typeof data !== 'object' || Array.isArray(data) || typeof data.title !== 'string' || data.title.trim() === '' || typeof data.seats !== 'number' || !Number.isInteger(data.seats) || data.seats < 0) throw new Error('活動欄位不合格');
  return data;
}
