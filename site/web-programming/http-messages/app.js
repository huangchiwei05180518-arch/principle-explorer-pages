'use strict';
const cases = {
  found: {request: 'GET /events/stargazing.html HTTP/1.1\nHost: example.test\nAccept: text/html', response: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>週六觀星活動</h1>', explanation: '收到200回應與HTML本文。這只代表這次資源請求成功，不代表活動報名已送出。'},
  missing: {request: 'GET /events/stragazing.html HTTP/1.1\nHost: example.test', response: 'HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\n找不到這個資源', explanation: '伺服器已回應，但指定資源找不到。先比較路徑拼字，不要直接判定整個網站斷線。'},
  server: {request: 'GET /events/stargazing.html HTTP/1.1\nHost: example.test', response: 'HTTP/1.1 500 Internal Server Error\nContent-Type: text/plain\n\n目前無法處理', explanation: '伺服器遇到意外狀況。讀者可稍後再試，開發者要查看服務端紀錄；不要讓讀者盲目重送付款等操作。'},
  offline: {request: '嘗試取得 /events/stargazing.html', response: '沒有收到HTTP回應，沒有HTTP狀態碼。', explanation: '連線失敗和404不同：這裡連回應都沒有。真實原因可能是斷網、名稱解析或連線問題，不能只從一則訊息判定。'}
};
const choice = document.getElementById('case');
let stage = 0;
function render() {
  const data = cases[choice.value];
  document.getElementById('request').textContent = stage >= 1 ? data.request : '按下一步，看瀏覽器準備的請求。';
  document.getElementById('response').textContent = stage >= 2 ? data.response : '尚未顯示回應。';
  document.getElementById('explanation').textContent = stage >= 2 ? data.explanation : '這是固定資料模擬，不會送出請求。';
  document.getElementById('next').disabled = stage === 2;
}
choice.addEventListener('change', function () { stage = 0; render(); });
document.getElementById('next').addEventListener('click', function () { if (stage < 2) stage = stage + 1; render(); });
document.getElementById('reset').addEventListener('click', function () { stage = 0; render(); });
render();
