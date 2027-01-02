// 主站索引產生器：node tools/build-main-index.test.mjs
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build, compare, currentRows, readPage} from './build-main-index.mjs';

// 讀頁規則
assert.deepEqual(readPage(`<main id="main"><h1 data-search-alias="甲|乙 &amp; 丙">大<em>標題</em></h1>
  <h2>只能落在整頁</h2>
  <section id="a"><h2>外層 id</h2><h3>沒標用語</h3><h3 id="b" data-topic-terms="詞一|詞二">標了用語</h3></section>
  <section id="c" data-toc-omit><h2>不進目錄</h2><h3 data-topic-terms="詞三">不進目錄但標了用語</h3></section>
  <details id="d"><h2>收合區</h2></details><h2 id="e">自己的 id</h2>
  <!-- <h2 id="x">註解</h2> --><script>"<h2 id='y'>程式</h2>"</script></main>`), {
  title: '大標題', aliases: ['甲', '乙 & 丙'],
  sections: [['a', '外層 id'], ['b', '標了用語', ['詞一', '詞二']], ['c', '不進目錄但標了用語', ['詞三']], ['e', '自己的 id']],
});

const index = new URL('../site/topic-index.json', import.meta.url), before = readFileSync(index, 'utf8');
const rebuilt = build(), current = currentRows(), found = compare(rebuilt, current);
assert.deepEqual(rebuilt.map(([url]) => url), current.map(([url]) => url), '網址與順序要一致');
assert.deepEqual(found.filter(item => item.type === 'other' || item.type === 'rows'), []);

// 清單沒有漏列：從兩邊各自拿掉清單寫到的項目後，其餘要逐字相同
const fields = {prerequisite: ['pre', 'start'], units: ['units', 'path'], start: ['start']};
for (const [at, old] of current.entries()) {
  const items = found.filter(item => item.url === old[0]), has = type => items.some(item => item.type === type);
  if (has('stale')) continue;
  const [a, b] = [structuredClone(old), structuredClone(rebuilt[at])];
  const count = (type, value) => items.filter(item => item.type === type && same(item, value)).length;
  const same = (item, [id, label]) => item.field === '#' + id && (item.current ?? item.rebuilt) === label;
  a[4] = a[4].filter(section => !(section[3] && count('term', section) + count('phrase', section)));
  b[4] = b[4].filter(section => !count('missing', section));
  if (has('alias')) a[5] = a[5].filter(alias => !items.find(item => item.type === 'alias').current.includes(alias));
  if (has('place') || has('units')) a[3] = b[3] = '';
  for (const [type, keys] of Object.entries(fields)) if (has(type)) for (const key of keys) { delete a[6][key]; delete b[6][key]; }
  assert.deepEqual(a, b, old[0]);
}

// 故意弄壞，要落在正確類別
const url = '/principle-explorer-pages/mathematics/number-theory/gcd/';
const broken = (change, type) => {
  const rows = structuredClone(current), result = change(rows.find(item => item[0] === url), rows) ?? rows;
  const extra = compare(rebuilt, result).filter(item => !found.some(known => JSON.stringify(known) === JSON.stringify(item)));
  assert.deepEqual([...new Set(extra.map(item => item.type))], [type], change.toString());
};
const cases = [
  [(item, rows) => rows.filter(other => other !== item), 'rows'],
  [(item, rows) => [...rows, item], 'rows'],
  [item => { item[1] = '舊標題'; }, 'stale'],
  [item => { item[4][0][1] = '舊小節'; }, 'stale'],
  [item => { item[4][0][0] = 'old-anchor'; }, 'stale'],
  [item => { item[4][0][2] = ['舊用語']; }, 'stale'],
  [item => { item[4].push(['gone', '已刪除的小節']); }, 'stale'],
  [item => { item[5] = ['舊別名']; }, 'stale'],
  [item => { item[4].shift(); }, 'missing'],
  [item => { item[4].reverse(); }, 'other'],
  [item => { item[2] = 'Lab'; }, 'other'],
  [item => { item[6].status = '選修'; }, 'other'],
  [item => { item[6].start = '別的起點'; }, 'other'],
  [item => { item[6].course = 'other-course'; }, 'other'],
];
for (const [change, type] of cases) broken(change, type);

// 不碰現有索引，也不准輸出到 site/
const tool = fileURLToPath(new URL('./build-main-index.mjs', import.meta.url)), site = path.dirname(fileURLToPath(index));
assert.notEqual(spawnSync(process.execPath, [tool, '--out', path.join(site, 'x')]).status, 0);
assert.notEqual(spawnSync(process.execPath, [tool, '--out', site]).status, 0);
assert.notEqual(spawnSync(process.execPath, [tool, '--out']).status, 0);
assert.equal(readFileSync(index, 'utf8'), before);
console.log(`重建 ${rebuilt.length} 列；差異 ${found.length} 筆都已分類且沒有漏列；${cases.length} 種弄壞都落在正確類別`);
