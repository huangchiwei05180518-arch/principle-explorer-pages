'use strict';
const run = document.getElementById('run');
const style = document.getElementById('style');
const mode = document.getElementById('mode');
const log = document.getElementById('log');
const status = document.getElementById('status');
let busy = false;
let count = 0;
function note(text) {
  const li = document.createElement('li');
  li.textContent = text;
  log.append(li);
}
function succeeded(data) {
  note('3：取得結果 → ' + data.title + '，剩餘' + data.seats + '席。');
  status.textContent = '成功。';
}
function failed(error) {
  note('3：處理失敗 → ' + error.message);
  status.textContent = '失敗，可重試。';
}
function finish() {
  busy = false;
  run.disabled = false;
  style.disabled = false;
  mode.disabled = false;
  note('4：完成收尾，按鈕重新啟用。');
}
async function withAwait(shouldFail) {
  try {
    const data = await getActivity(shouldFail);
    succeeded(data);
  } catch (error) {
    failed(error);
  } finally {
    finish();
  }
}
function withThen(shouldFail) {
  return getActivity(shouldFail).then(succeeded).catch(failed).finally(finish);
}
run.addEventListener('click', function () {
  if (busy) return;
  busy = true;
  log.replaceChildren();
  run.disabled = true;
  style.disabled = true;
  mode.disabled = true;
  status.textContent = '等待中；旁邊的計數仍可操作。';
  note('1：啟動取得活動。');
  const shouldFail = mode.value === 'fail';
  if (style.value === 'await') withAwait(shouldFail);
  else withThen(shouldFail);
  note('2：呼叫端繼續，不等待結果。');
});
document.getElementById('count').addEventListener('click', function () {
  count = count + 1;
  document.getElementById('counter').textContent = '獨立操作 ' + count + ' 次。';
});
