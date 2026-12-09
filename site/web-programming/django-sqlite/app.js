'use strict';
(() => {
 const fixed = [{code:'moon',title:'月面觀察'},{code:'stars',title:'星座辨認'}];
 let memory=[], disk=[], selected='moon';
 const byId=id=>document.getElementById(id);
 function draw(){
  byId('memory').textContent=memory.length?memory.map(r=>r.code+'：'+r.title).join('\n'):'（空）';
  byId('disk').textContent=disk.length?disk.map(r=>r.code+'：'+r.title).join('\n'):'（空）';
  byId('lookup-result').textContent='';
 }
 byId('seed').onclick=()=>{memory=structuredClone(fixed);disk=structuredClone(fixed);draw();byId('status').textContent='兩邊各放入 2 筆固定資料。再放一次仍是 2 筆，沒有累加。';};
 byId('restart').onclick=()=>{memory=[];draw();byId('status').textContent='模擬結束並重啟程式：記憶體清空，檔案資料仍在。真實練習會由 SQLite 檔案重新讀取。';};
 byId('reset').onclick=()=>{memory=[];disk=[];draw();byId('status').textContent='教具已重設。這不會刪除電腦上的任何檔案。';};
 byId('key').onchange=e=>{selected=e.target.value;byId('lookup-result').textContent='';};
 byId('lookup').onclick=()=>{const r=disk.find(x=>x.code===selected);byId('lookup-result').textContent=r?'主鍵 '+r.code+' 對到「'+r.title+'」；不是第幾列。':'尚未放入示範資料，先按「放入固定資料」。';};
 draw();
})();