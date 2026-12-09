'use strict';
function validateActivity(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) throw new Error('欄位錯誤：需要一個活動物件。');
  if (typeof data.title !== 'string' || data.title.trim() === '') throw new Error('欄位錯誤：title需要非空文字。');
  if (typeof data.seats !== 'number' || !Number.isInteger(data.seats) || data.seats < 0) throw new Error('欄位錯誤：seats需要非負整數。');
  return data;
}
async function loadActivity(url, record) {
  const response = await fetch(url, {mode:'same-origin'});
  record('收到 HTTP ' + response.status);
  if (response.ok === false) throw new Error('HTTP失敗：' + response.status);
  let data;
  try { data = await response.json(); }
  catch (error) { throw new Error('本文解析失敗：沒有取得可讀的JSON本文，或本文傳輸中斷。'); }
  record('JSON解析完成；還要檢查欄位。');
  return validateActivity(data);
}
