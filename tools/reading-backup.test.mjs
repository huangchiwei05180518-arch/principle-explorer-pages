// 本機續讀備份：node tools/reading-backup.test.mjs
import assert from 'node:assert/strict';
import {exportBackup, parseBackup, restoreBackup} from '../site/courses/reading-backup.mjs';

const base = '/principle-explorer-pages/', read = 'principle-lab-completed-v1', fixed = 'principle-lab-reading-place-v1', recent = 'principle-lab-recent-reading-v1';
function memory(values = {}, limit = Infinity) {
  const store = Object.create({
    getItem(key) { return Object.hasOwn(this, key) ? this[key] : null; },
    setItem(key, value) { if (writes++ >= limit) throw new Error('QuotaExceeded'); this[key] = String(value); },
    removeItem(key) { delete this[key]; },
  });
  let writes = 0;
  return Object.assign(store, values);
}
const place = (slug, title) => ({path: base + slug + '/#practice', title, section: '自查'});
const full = {[read]: JSON.stringify([base + 'a', base + 'b']), [fixed]: JSON.stringify(place('a', '甲')), [recent]: JSON.stringify(place('b', '乙')),
  [recent + '-number-theory']: JSON.stringify(place('b', '乙')), 'principle-web-first-site-v1': '"作答"'};

// 匯出 → 清空 → 還原，內容一致；別的資料不進備份
const text = JSON.stringify(exportBackup(memory(full))), empty = memory();
assert.ok(!text.includes('作答'));
assert.deepEqual(restoreBackup(empty, parseBackup(text)), {added: 2, positions: 3});
const {'principle-web-first-site-v1': ignored, ...progress} = full;
assert.deepEqual({...empty}, progress);

// 已讀合併，不會少；續讀位置採用備份
const other = memory({[read]: JSON.stringify([base + 'b', base + 'c']), [recent]: JSON.stringify(place('c', '丙'))});
assert.equal(restoreBackup(other, parseBackup(text)).added, 1);
assert.deepEqual(JSON.parse(other[read]), ['b', 'c', 'a'].map(slug => base + slug));
assert.equal(JSON.parse(other[recent]).title, '乙');

// 本機有壞資料時仍能匯出，且匯出的檔案一定能還原
const damaged = exportBackup(memory({[read]: '{壞', [recent]: '{"path":"//evil.example/#x"}', [fixed]: full[fixed]}));
assert.deepEqual(damaged.completed, []);
assert.deepEqual(Object.keys(damaged.positions), ['fixed']);
parseBackup(JSON.stringify(damaged));

// 壞檔一律整份拒絕
const good = JSON.parse(text), bad = {
  截斷: text.slice(0, -20), 空檔: '', 陣列: '[]', null: 'null', 別的格式: '{"completed":[]}',
  新版本: {...good, version: 2}, 已讀不是清單: {...good, completed: 'a'}, 已讀混入數字: {...good, completed: [...good.completed, 1]},
  外站已讀: {...good, completed: ['https://evil.example/']}, 跳出本站: {...good, completed: [base + '../other/']},
  沒有位置欄: {...good, positions: undefined}, 未知位置: {...good, positions: {other: good.positions.recent}},
  原型鍵: text.replace('"recent"', '"__proto__x"'), 腳本連結: {...good, positions: {recent: {path: 'javascript:alert(1)#x'}}},
  雙斜線: {...good, positions: {recent: {path: '//evil.example/#x'}}}, 沒有段落: {...good, positions: {recent: {path: base + 'a/'}}},
  標題不是字: {...good, positions: {recent: {...good.positions.recent, title: {}}}}, 空備份: {...good, completed: [], positions: {}},
};
for (const [name, value] of Object.entries(bad)) assert.throws(() => parseBackup(typeof value === 'string' ? value : JSON.stringify(value)), Error, name);

// 寫到一半失敗要完全復原
for (const limit of [0, 1, 2, 3]) {
  const before = {[read]: JSON.stringify([base + 'c']), [recent]: JSON.stringify(place('c', '丙'))}, tight = memory(before, limit);
  const set = Object.getPrototypeOf(tight).setItem; let failed = false;
  tight.__proto__.setItem = function (key, value) { if (failed) this[key] = value; else try { set.call(this, key, value); } catch (error) { failed = true; throw error; } };
  assert.throws(() => restoreBackup(tight, parseBackup(text)));
  assert.deepEqual({...tight}, before, '第 ' + limit + ' 次寫入失敗');
}
console.log(`備份與還原通過；拒絕 ${Object.keys(bad).length} 種壞檔`);
