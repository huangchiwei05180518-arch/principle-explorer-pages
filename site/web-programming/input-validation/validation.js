'use strict';
function validateName(raw, existing) {
  const name = raw.trim();
  if (name === '') { return { ok: false, message: '請輸入物品名稱，不能只有空白。' }; }
  if (name.length > 20) { return { ok: false, message: '名稱最多 20 個 UTF-16 計數單位，請縮短。' }; }
  for (const saved of existing) {
    if (saved === name) { return { ok: false, message: '這個名稱已經在清單中。' }; }
  }
  if (existing.length >= 10) { return { ok: false, message: '示例最多保留 10 項，請先清除自訂項目。' }; }
  return { ok: true, name: name, message: '可以加入。' };
}
