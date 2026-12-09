'use strict';
(function () {
  const names=['送出 A','送出 B','B 成功回來','A 成功回來','A 執行收尾'];
  function advance(state, guard) {
    const s=Object.assign({},state); s.step++;
    if(s.step===1){s.latest=1;s.status='等待 A';s.note='A 取得編號 1。';}
    if(s.step===2){s.latest=2;s.status='等待 B';s.note='B 取得編號 2；A 刻意忽略取消。';}
    if(s.step===3){s.result='B：週六觀星活動';s.status='B 完成';s.note='B 的編號 2 等於最新編號，顯示 B。';}
    if(s.step===4){if(guard){s.note='A 的編號 1 不等於 2，拒絕過期成功，仍顯示 B。';}else{s.result='A：週五觀星活動';s.status='A 完成（過期覆蓋）';s.note='沒有防線：A 最後回來，錯誤覆蓋 B。';}}
    if(s.step===5){if(guard){s.note='A 收尾也檢查編號，不改 B 的狀態。';}else{s.status='A 已收尾（舊工作改動狀態）';s.note='沒有防線：A 的收尾又改動主要狀態。';}}
    return s;
  }
  if(typeof module!=='undefined') module.exports={advance};
  if(typeof document==='undefined') return;
  const next=document.getElementById('race-next'); if(!next)return;
  const guard=document.getElementById('race-guard'), log=document.getElementById('race-log');let state;
  function reset(){state={step:0,latest:0,result:'無結果',status:'尚未開始。預測：最後應保留 B。'};log.replaceChildren();render();}
  function render(){document.getElementById('race-status').textContent=state.status;document.getElementById('race-result').textContent='目前畫面：'+state.result;next.disabled=state.step>=5;next.textContent=state.step>=5?'實驗完成':'下一步：'+names[state.step];}
  next.addEventListener('click',function(){if(state.step>=5)return;state=advance(state,guard.checked);const li=document.createElement('li');li.textContent=names[state.step-1]+'：'+state.note;log.append(li);render();});
  guard.addEventListener('change',reset);document.getElementById('race-reset').addEventListener('click',reset);reset();
})();
