'use strict';
function validateName(raw, items) {
  const name = raw.trim();
  if (name === '') return { ok: false, message: '請輸入物品名稱。' };
  if (name.length > 20) return { ok: false, message: '名稱最多 20 個 UTF-16 計數單位。' };
  for (const item of items) {
    if (item.name === name) return { ok: false, message: '清單已有同名物品，請先移除同名項目。' };
  }
  if (items.length >= 10) return { ok: false, message: '清單已達 10 項，請先移除一項。' };
  return { ok: true, name: name };
}
function removeById(items, id) {
  const index = items.findIndex(function (item) { return item.id === id; });
  if (index === -1) return null;
  const item = items[index];
  items.splice(index, 1);
  return { item: item, index: index };
}
