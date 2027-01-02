// 本機續讀備份：node tools/reading-backup.test.mjs
import assert from 'node:assert/strict';
import {exportBackup, parseBackup, restoreBackup, restoreKeeper} from '../site/courses/reading-backup.mjs';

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

// 持續故障：從第 limit 次寫入起 setItem 一直失敗，removeItem 仍然成功。
// 原有的鍵一個都不能消失，沒寫到的鍵完全不能碰，改不回去時錯誤必須說有變動。
const places = {[fixed]: JSON.stringify(place('c', '丙')), [recent]: JSON.stringify(place('c', '丙'))};
const originals = {[read]: JSON.stringify([base + 'c']), ...places};
const attempt = (store, backup = parseBackup(text)) => { try { restoreBackup(store, backup); } catch (error) { return error; } assert.fail('應該要失敗'); };
function faulty(values, limit, {remove = true, readFails = false, until = Infinity} = {}) {
  const store = memory(values), {getItem, removeItem} = Object.getPrototypeOf(store), touched = new Set(); let calls = 0, broken = false;
  Object.assign(Object.getPrototypeOf(store), {
    setItem(key, value) { const call = calls++; if (call >= limit && call < limit + until) { broken = true; throw new Error('QuotaExceeded'); } touched.add(key); this[key] = String(value); },
    removeItem(key) { touched.add(key); if (!remove) throw new Error('remove'); removeItem.call(this, key); },
    getItem(key) { if (broken && readFails) throw new Error('read'); return getItem.call(this, key); },
  });
  return {store, touched};
}
const order = [fixed, recent, recent + '-number-theory', read];
for (const values of [originals, places, {[read]: originals[read]}, {}]) for (const limit of [0, 1, 2, 3]) {
  const {store, touched} = faulty(values, limit), error = attempt(store), label = `持續失敗，第 ${limit} 次起，原有 ${Object.keys(values).length} 鍵`;
  for (const key of Object.keys(values)) assert.notEqual(store.getItem(key), null, label + '，被清掉 ' + key);
  for (const key of order.slice(limit)) assert.ok(!touched.has(key) && store.getItem(key) === (values[key] ?? null), label + '，動到沒寫過的 ' + key);
  let intact = true;
  try { assert.deepEqual({...store}, values); } catch { intact = false; }
  assert.equal(error.changed, !intact, label + '，回報與實際不符');
}
assert.equal(attempt(faulty(originals, 0).store).changed, false);
assert.equal(attempt(faulty(originals, 1).store).changed, true);
// 只失敗一次：完全復原。新寫入的鍵刪不掉、或寫壞後讀不回來：不能說沒有變動
const once = faulty(originals, 2, {until: 1});
assert.equal(attempt(once.store).changed, false);
assert.deepEqual({...once.store}, originals);
assert.equal(attempt(faulty({}, 1, {remove: false}).store).changed, true);
assert.equal(attempt(faulty(originals, 1, {readFails: true}).store).changed, true);

// 真的空間不足：以總字數為上限，較長的已讀清單放不下時要完全復原
{
  const store = memory(originals), used = () => Object.entries({...store}).reduce((sum, [key, value]) => sum + key.length + value.length, 0), cap = used() + 60;
  Object.getPrototypeOf(store).setItem = function (key, value) {
    if (used() - (Object.hasOwn(this, key) ? key.length + this[key].length : 0) + key.length + value.length > cap) throw new Error('QuotaExceeded');
    this[key] = value;
  };
  assert.equal(attempt(store, {...parseBackup(text), completed: Array.from({length: 20}, (_, index) => base + 'long-' + index)}).changed, false);
  assert.deepEqual({...store}, originals);
}

// 連續還原：每次都要留得住當下的紀錄。fail() 之後只放行 1 次寫入，heal() 恢復正常。
function session(values = originals) {
  const store = memory(values), proto = Object.getPrototypeOf(store), keeper = restoreKeeper(); let allowed = Infinity;
  proto.setItem = function (key, value) { if (allowed-- <= 0) throw new Error('QuotaExceeded'); this[key] = String(value); };
  const attempt = (backup = parseBackup(text)) => { try { keeper.restore(store, backup); return '成功'; } catch (error) { return error.changed ? '有變動' : '沒變動'; } };
  return {store, keeper, attempt, fail: (writes = 1) => { allowed = writes; }, heal: () => { allowed = Infinity; },
    read: slug => { store[read] = JSON.stringify([...JSON.parse(store[read]), base + slug]); store[recent] = JSON.stringify(place(slug, slug)); },
    kept: () => keeper.kept.map(item => item.completed.map(href => href.slice(base.length)).join() + '/' + item.positions.recent?.title)};
}
// 故障 → 用快照成功復原 → 新閱讀 → 再故障：留下的是第二次還原前的紀錄
let run = session(); run.fail();
assert.equal(run.attempt(), '有變動'); assert.deepEqual(run.kept(), ['c/丙']);
run.heal(); assert.equal(run.attempt(parseBackup(JSON.stringify(run.keeper.kept[0]))), '成功');
run.read('new'); run.fail(); assert.equal(run.attempt(), '有變動'); assert.deepEqual(run.kept(), ['c,new/new']);
// 故障 → 直接重試兩次（一次有變動、一次沒變動）：仍是最早那份，不會被混過的內容蓋掉
run = session(); run.fail(); run.attempt(); run.fail(2); assert.equal(run.attempt(), '有變動'); run.fail(0); assert.equal(run.attempt(), '沒變動'); assert.deepEqual(run.kept(), ['c/丙']);
// 故障 → 沒復原就有新閱讀 → 再故障（或沒變動）→ 又重試：兩份都在，不重複
for (const writes of [1, 0]) {
  run = session(); run.fail(); run.attempt(); run.read('new'); run.fail(writes); run.attempt(); run.fail(writes); run.attempt();
  assert.deepEqual(run.kept(), ['c/丙', 'c,new/new']);
}
// 沒有故障時只留最近一份；沒變動的失敗也會換成最新的；原本沒有紀錄就不留
run = session(); run.attempt(); run.read('new'); run.attempt(); assert.deepEqual(run.kept(), ['c,a,b,new/new']);
run = session(); run.fail(0); run.attempt(); run.read('new'); run.fail(0); run.attempt(); assert.deepEqual(run.kept(), ['c,new/new']);
run = session({}); run.attempt(); assert.deepEqual(run.kept(), []);
console.log(`備份與還原通過；含持續寫入失敗與連續還原；拒絕 ${Object.keys(bad).length} 種壞檔`);
