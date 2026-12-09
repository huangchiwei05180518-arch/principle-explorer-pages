'use strict';
const cases = {
  valid: {input:"dispatch('GET', '/activity', '3')", steps:['路徑存在 → 方法GET','人數為ASCII數字，轉為整數3','20 − 8 = 12；3 ≤ 12'], output:'200 · remaining=12 · requested=3 · fits=True'},
  full: {input:"dispatch('GET', '/activity', '13')",steps:['路徑存在 → 方法GET','13符合1至99的輸入規則','13 > 12，查詢成功但容納條件不符合'],output:'200 · remaining=12 · requested=13 · fits=False'},
  invalid: {input:"dispatch('GET', '/activity', '0')",steps:['路徑存在 → 方法GET','字串可轉整數0','低於1 → raise ValueError → except轉為參數錯誤'],output:'400 · 人數至少1人'},
  method: {input:"dispatch('POST', '/activity', '3')",steps:['路徑存在','方法不是GET','不進行人數查詢，不修改資料'],output:'405 · 此模型只接受GET'},
  missing: {input:"dispatch('GET', '/missing', '3')",steps:['路徑不是/activity','先回路徑錯誤','不查方法或人數'],output:'404 · 找不到資源'}
};
document.getElementById('run').addEventListener('click', function () {
  const item=cases[document.getElementById('case').value];
  document.getElementById('call').textContent=item.input;
  const trace=document.getElementById('trace');trace.replaceChildren();
  for(const text of item.steps){const li=document.createElement('li');li.textContent=text;trace.append(li);}
  document.getElementById('result').textContent=item.output;
});
