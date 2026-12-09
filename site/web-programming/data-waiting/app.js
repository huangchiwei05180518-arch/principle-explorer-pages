'use strict';
function readEvent(raw) {
  let data;
  try { data = JSON.parse(raw); }
  catch (error) { return { ok: false, message: '文字不是有效JSON，請檢查雙引號與逗號。' }; }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return { ok: false, message: '本練習需要一個活動物件。' };
  if (typeof data.title !== 'string' || data.title.trim() === '') return { ok: false, message: 'title必須是非空白文字。' };
  if (typeof data.seats !== 'number' || Number.isInteger(data.seats) === false || data.seats < 0) return { ok: false, message: 'seats必須是大於或等於0的整數。' };
  return { ok: true, title: data.title, seats: data.seats };
}
const raw = document.getElementById('raw');
document.getElementById('parse').addEventListener('click', function () {
  const result = readEvent(raw.value);
  const output = document.getElementById('parsed');
  if (result.ok === false) { output.textContent = result.message; return; }
  output.textContent = result.title + '：剩餘 ' + result.seats + ' 席。';
});
let timer = null;
let count = 0;
const start = document.getElementById('start');
const mode = document.getElementById('mode');
const state = document.getElementById('state');
start.addEventListener('click', function () {
  if (timer !== null) return;
  const selected = mode.value;
  start.disabled = true;
  mode.disabled = true;
  state.textContent = '等待中：計時器已排程，試試旁邊的計數按鈕。';
  timer = setTimeout(function () {
    timer = null;
    start.disabled = false;
    mode.disabled = false;
    if (selected === 'ok') state.textContent = '成功：模擬活動資料已就緒。沒有發出網路請求。';
    else state.textContent = '失敗：模擬無法取得資料。可按開始模擬重試。';
  }, 1500);
});
document.getElementById('count').addEventListener('click', function () {
  count = count + 1;
  document.getElementById('counter').textContent = '已操作 ' + count + ' 次。';
});
document.getElementById('reset').addEventListener('click', function () {
  clearTimeout(timer);
  timer = null;
  start.disabled = false;
  mode.disabled = false;
  state.textContent = '尚未開始。重設會取消本次計時，不會有舊結果回來。';
});
