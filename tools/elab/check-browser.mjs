// 瀏覽器實走：node tools/elab/check-browser.mjs [截圖資料夾]。需要 Playwright。
// 1280／390／320 三種寬度，JS 開與關；另測兩個既有實驗、Worker 各種失敗、引擎下載失敗、全部網表在瀏覽器的結果。
import {existsSync, readFileSync, statSync} from 'node:fs';
import http from 'node:http';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startEngine} from '../../site/courses/labs/cmos/spice-core.mjs';
import {encode} from '../../site/courses/labs/elab/definition.mjs';
import {decks, digest} from './compare-engines.mjs';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = createRequire(path.join(process.execPath, '../../lib/node_modules/'))('playwright'); }
const site = fileURLToPath(new URL('../../site', import.meta.url)), base = '/principle-explorer-pages', shots = process.argv[2];
const types = {html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', png: 'image/png', webp: 'image/webp', gz: 'application/gzip'};
const server = http.createServer((request, response) => {
  let file = path.join(site, decodeURIComponent(new URL(request.url, 'http://x').pathname).replace(base, ''));
  if (file.endsWith('/')) file += 'index.html';
  if (!file.startsWith(site) || !existsSync(file) || statSync(file).isDirectory()) return response.writeHead(404).end();
  response.writeHead(200, {'content-type': types[file.split('.').pop()] ?? 'application/octet-stream'}).end(readFileSync(file));
}).listen(0, '127.0.0.1');
await new Promise(done => server.once('listening', done));
const root = `http://127.0.0.1:${server.address().port}${base}`, lab = root + '/courses/labs/elab/', article = root + '/digital-integrated-circuits/inverter-delay/';
const browser = await playwright.chromium.launch();
let failed = 0, passed = 0;
const check = (name, condition, detail = '') => { condition ? passed++ : failed++; if (!condition) console.log(`  FAIL ${name} ${detail}`); };
const ready = page => page.waitForFunction(() => /已由 ngspice|未完成|沒有啟動/.test(document.querySelector('#status').textContent), null, {timeout: 20000});
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const text = (page, selector) => page.locator(selector).innerText();
const slide = async (page, id, value) => { await page.locator('#p-' + id).evaluate((node, next) => { node.value = next; node.dispatchEvent(new Event('input', {bubbles: true})); }, value); await page.waitForTimeout(150); await ready(page); };
const open = async (width, options = {}) => {
  const phone = width < 700, context = await browser.newContext({viewport: {width, height: phone ? 844 : 900}, isMobile: phone, hasTouch: phone, deviceScaleFactor: shots ? 2 : 1, permissions: [], ...options});
  const page = await context.newPage(); page.errors = [];
  page.on('pageerror', error => page.errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400 && !/reading-progress/.test(response.url())) page.errors.push(response.status() + ' ' + response.url()); });
  return page;
};
const snap = async (page, name) => { if (shots) await page.screenshot({path: path.join(shots, name + '.png'), fullPage: true}); };
const nand = {v: 1, id: 'nand2', title: 'NAND2', use: 'teach-180@1',
  parts: [['P1', 'pmos', 'Y', 'A', 'VDD'], ['P2', 'pmos', 'Y', 'B', 'VDD'], ['N1', 'nmos', 'Y', 'A', 'X'], ['N2', 'nmos', 'X', 'B', '0']].map(([id, kind, d, g, s]) => ({id, kind, d, g, s, b: kind === 'pmos' ? 'VDD' : '0', w: 2, l: .18})),
  stimuli: [{id: 'VDD', p: 'VDD', dc: 1.8, supply: true}, {id: 'VA', p: 'A', pulse: {lo: 0, hi: 1.8, delay: '1n', rise: '80p', fall: '80p', width: '3n', period: '7n'}}, {id: 'VB', p: 'B', dc: 1.8}],
  runs: {tran: {step: '5p', stop: '7n'}}, tests: [{name: '真值表', why: 'NAND：兩個輸入都是 1 才輸出 0。', vectors: [[0, 0, 1], [0, 1, 1], [1, 0, 1], [1, 1, 0]].map(([A, B, Y]) => ({A, B, Y}))}]};

async function walk(width) {
  const lost = [], ok = (name, condition, detail) => { check(name, condition, detail); if (!condition) lost.push(name); }, page = await open(width), act = selector => width < 700 ? page.tap(selector) : page.click(selector), tab = async name => { if (await page.locator(`[data-view=${name}]`).isVisible()) await act(`[data-view=${name}]`); };
  await page.goto(article);
  ok('文章兩張平台圖', await page.locator('#measured-delay svg[role=img]').count() === 2);
  ok('文章橫溢', await overflow(page) <= 0, await overflow(page)); await snap(page, `article-${width}`);
  await page.getByRole('link', {name: '動手改這個電路'}).click(); await ready(page);
  ok('從文章帶入 80 fF', /144\.3 ps/.test(await text(page, '#measures')) && /80 fF/.test(await text(page, '#status')), await text(page, '#measures'));
  ok('模擬在 Worker 裡', page.workers().length === 1);
  ok('波形橫溢', await overflow(page) <= 0, await overflow(page)); await snap(page, `wave-${width}`);
  await act('#pin'); await slide(page, 'CL', 20);
  ok('改成 20 fF 並保留對照', /51\.3 ps\s+對照 144\.3/.test(await text(page, '#measures')), await text(page, '#measures'));
  ok('網址跟著更新', !/CL=/.test(page.url()) && /def=inv-load/.test(page.url()), page.url()); await snap(page, `compare-${width}`);
  await act('#unpin');
  await tab('lay'); ok('版圖有圖', await page.locator('#layout svg').isVisible()); await act('[data-cut=p]');
  ok('切換剖面', /PMOS/.test(await text(page, '#layout'))); ok('版圖橫溢', await overflow(page) <= 0, await overflow(page)); await snap(page, `layout-${width}`);
  await tab('test'); await act('#test'); await page.waitForFunction(() => /／/.test(document.querySelector('#verdict').textContent));
  ok('測項全過', await text(page, '#verdict') === '4／4 通過', await text(page, '#verdict')); ok('測試橫溢', await overflow(page) <= 0, await overflow(page)); await snap(page, `test-${width}`);
  await tab('sch'); await act('#play'); await page.waitForTimeout(900); await act('#play');
  ok('播放後時間前進', await page.locator('#cursor').evaluate(node => Number(node.value)) > 0);
  await page.locator('#cursor').evaluate(node => { node.value = 155; node.dispatchEvent(new Event('input', {bubbles: true})); });
  ok('顯示電流', /MN1 \d{3} µA/.test(await text(page, '#live')), await text(page, '#live')); await snap(page, `circuit-${width}`);
  // 改壞再修好：把 NMOS 閘極接到源極（地）。
  await act('#editor summary');
  const pin = async name => { const target = page.locator(`[data-pin="${name}"] circle`).first(); await target.scrollIntoViewIfNeeded(); await page.evaluate(() => scrollBy(0, 60)); width < 700 ? await target.tap({force: true}) : await target.click({force: true}); };
  await pin('MN1.g'); ok('選取提示', /已選 MN1 閘極/.test(await text(page, '#picked')), await text(page, '#picked')); await pin('MN1.s'); await ready(page);
  ok('改接後網址帶完整電路', /#c=1\./.test(page.url()), page.url()); ok('編輯橫溢', await overflow(page) <= 0, await overflow(page)); await snap(page, `edit-${width}`);
  const broken = page.url();
  await tab('test'); await act('#test'); await page.waitForFunction(() => /／/.test(document.querySelector('#verdict').textContent));
  ok('壞電路會被擋下', /^0／4/.test(await text(page, '#verdict')) && /A＝1 時，Y 應為 0，實際/.test(await text(page, '#tests')), await text(page, '#verdict') + await text(page, '#tests'));
  const other = await page.context().newPage(); await other.goto(broken); await ready(other);
  ok('分享網址重現同一電路', await other.locator('[data-pin="MN1.g"]').getAttribute('aria-label') === 'MN1 閘極，接 地'); await other.close();
  await tab('sch'); await act('#undo'); await ready(page); ok('上一步回到原電路', /def=inv-load/.test(page.url()) && await page.locator('[data-pin="MN1.g"]').getAttribute('aria-label') === 'MN1 閘極，接 A', page.url());
  await page.goto('about:blank'); await page.goto(`${lab}?view=test#c=${await encode(nand)}`); await ready(page); await act('#test'); await page.waitForFunction(() => /／/.test(document.querySelector('#verdict').textContent));
  ok('自訂 NAND 真值表', await text(page, '#verdict') === '1／1 通過', await text(page, '#verdict'));
  await tab('lay'); ok('自訂 NAND 版圖', await page.locator('#layout svg').isVisible()); ok('NAND 橫溢', await overflow(page) <= 0, await overflow(page)); await snap(page, `nand-${width}`);
  ok('沒有 JS 錯誤或 404', !page.errors.length, page.errors.join('；'));
  await page.context().close();
  const plain = await open(width, {javaScriptEnabled: false});
  await plain.goto(lab); ok('JS 關閉：三張圖', await plain.locator('.panel svg[role=img]:visible').count() === 3); ok('JS 關閉：沒有空按鈕', await plain.locator('main button:visible').count() === 0); ok('JS 關閉：橫溢', await overflow(plain) <= 0, await overflow(plain)); await snap(plain, `nojs-${width}`);
  await plain.goto(article); ok('JS 關閉：文章圖與數字', await plain.locator('#measured-delay svg').count() === 2 && /144\.3/.test(await plain.locator('[aria-label=輸出下降延遲]').innerText()));
  await plain.context().close();
  console.log(`${width}px：${lost.length ? '有失敗' : '通過'}`);
}
async function fallbacks() { // 鍵盤接線、錯誤網址、退路
  const lost = [], ok = (name, condition, detail) => { check(name, condition, detail); if (!condition) lost.push(name); }, page = await open(1280);
  await page.goto(`${lab}?CL=999`); await ready(page); ok('超出範圍的參數', /要在 2 到 120 fF 之間/.test(await text(page, '#status')) && /51\.3/.test(await text(page, '#measures')), await text(page, '#status'));
  await page.goto('about:blank'); await page.goto(`${lab}#c=1.abcd`); await ready(page); ok('壞掉的分享網址', /讀不出來/.test(await text(page, '#status')), await text(page, '#status'));
  await page.click('#editor summary'); await page.focus('[data-pin="MN1.g"]'); await page.keyboard.press('Enter'); await page.focus('[data-pin="MN1.s"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  ok('鍵盤可以改接', await page.locator('[data-pin="MN1.g"]').getAttribute('aria-label') === 'MN1 閘極，接 地'); await page.context().close();
  const slow = await open(390); await slow.goto(lab); await ready(slow);
  const recovered = await slow.evaluate(async url => { const {simulate} = await import(url); const deck = 'x\nV1 a 0 PULSE(0 1 0 1p 1p 1n 2n)\nR1 a b 1k\nC1 b 0 1p\n'; const late = await simulate(deck + '.tran 1p 2u\n.save v(b)\n.end', {timeout: 5}).then(() => '沒有逾時', error => error.message); const next = await simulate(deck + '.tran 10p 4n\n.save v(b)\n.end'); return [late, next.result.numPoints > 100]; }, root + '/courses/labs/cmos/spice-session.mjs');
  ok('模擬逾時會停止並重新啟動', /已停止/.test(recovered[0]) && recovered[1], recovered.join()); await slow.context().close();
  const offline = await open(390); await offline.route('**/*.wasm.gz', route => route.abort()); await offline.goto(lab); await ready(offline);
  ok('引擎下載失敗時保留靜態圖', /沒有啟動/.test(await text(offline, '#status')) && await offline.locator('#schematic svg').isVisible(), await text(offline, '#status')); await offline.context().close();
  console.log(`退路與鍵盤：${lost.length ? '有失敗' : '通過'}`);
}
// 兩個要按鈕才會模擬的既有實驗：新引擎和原版引擎各跑一次，畫面、CSV、匯出圖都要相同。
const labs = root + '/courses/labs/cmos/';
const useOriginal = page => page.route('**/spice-core.mjs', async route => { const response = await route.fetch(); await route.fulfill({response, body: (await response.text()).replace("SLIM='./engine-slim.mjs'", "SLIM='./engine.mjs'")}); });
const finished = page => page.waitForFunction(() => { const button = document.querySelector('#run'), status = document.querySelector('#status').textContent; return !button.disabled && /完成|均符合|未完成|尚未驗證/.test(status); }, null, {timeout: 30000});
const runStack = async page => {
  await page.click('#run'); await finished(page);
  return page.evaluate(async () => ({status: document.querySelector('#status').textContent, table: document.querySelector('#case-data').innerText, files: await Promise.all([...document.querySelectorAll('#case-data a, #wave a')].map(async link => link.download + '\n' + await (await fetch(link.href)).text()))}));
};
const runFooted = async (page, gate) => {
  await page.selectOption('#gate', gate); await page.click('#run'); await finished(page);
  return page.evaluate(() => ({status: document.querySelector('#status').textContent, table: document.querySelector('#values').innerText}));
};
async function existing(width) {
  const lost = [], ok = (name, condition, detail) => { check(name, condition, detail); if (!condition) lost.push(name); }, seen = [];
  for (const original of [false, true]) {
    const page = await open(width), loaded = []; page.on('request', request => { if (/engine(-slim)?\.mjs/.test(request.url())) loaded.push(request.url().split('/').pop()); });
    if (original) await useOriginal(page);
    await page.goto(labs + 'dynamic-stack-sizing/'); const stack = await runStack(page); ok(`${width}px 動態堆疊橫溢`, await overflow(page) <= 0, await overflow(page)); if (!original) await snap(page, `stack-${width}`);
    await page.goto(labs + 'footed-gate-sizing/'); const footed = []; for (const gate of ['inv', 'nand', 'nor']) footed.push(await runFooted(page, gate)); ok(`${width}px 底部開關橫溢`, await overflow(page) <= 0, await overflow(page)); if (!original) await snap(page, `footed-${width}`);
    ok(`${width}px 用對引擎`, loaded.length && loaded.every(name => name === (original ? 'engine.mjs' : 'engine-slim.mjs')), loaded.join()); ok(`${width}px 沒有錯誤`, !page.errors.length, page.errors.join());
    seen.push({stack, footed}); await page.context().close();
  }
  ok(`${width}px 動態堆疊三組都算完`, /^三組模擬完成/.test(seen[0].stack.status) && seen[0].stack.files.length === 7, seen[0].stack.status);
  ok(`${width}px 底部開關三種閘都符合接線`, seen[0].footed.every(item => /均符合接線/.test(item.status)), seen[0].footed.map(item => item.status).join());
  ok(`${width}px 兩個實驗和原版引擎相同`, JSON.stringify(seen[0]) === JSON.stringify(seen[1]));
  if (width === 1280) console.log('  ' + seen[0].stack.table.replace(/\s+/g, ' ') + '\n  ' + seen[0].footed.map(item => item.table.replace(/\s+/g, ' ')).join('\n  '));
  console.log(`既有實驗 ${width}px：${lost.length ? '有失敗' : '通過'}`);
}
// 每種 Worker 失敗都要能繼續用。假 Worker 在頁面載入前換上。
const broken = {
  '建構時丟例外': {fake: () => { window.Worker = class { constructor() { throw Error('blocked'); } }; }},
  '不支援模組 Worker': {fake: () => { window.Worker = class { constructor() { setTimeout(() => this.onerror(new Event('error', {cancelable: true})), 5); } terminate() {} postMessage() {} }; }},
  '啟動途中當掉': {fake: () => { window.Worker = class { constructor() { setTimeout(() => { this.onmessage({data: {type: 'alive'}}); this.onmessage({data: {type: 'crashed', message: 'x'}}); }, 5); } terminate() {} postMessage() {} }; }},
  '完全沒有回應': {fake: () => { window.Worker = class { terminate() {} postMessage() {} }; }, skip: 15001},
  '有回應但一直沒就緒': {fake: () => { window.Worker = class { constructor() { setTimeout(() => this.onmessage({data: {type: 'alive'}}), 5); } terminate() {} postMessage() {} }; }, skip: 120001},
};
async function retreats() {
  const lost = [], ok = (name, condition, detail) => { check(name, condition, detail); if (!condition) lost.push(name); };
  await Promise.all(Object.entries(broken).map(async ([name, {fake, skip}]) => {
    const page = await open(390); if (skip) await page.clock.install(); await page.addInitScript(fake);
    await page.goto(labs + 'dynamic-stack-sizing/'); await page.click('#run');
    if (skip) { await page.waitForTimeout(500); ok(name + '：時限前先等', await page.locator('#run').isDisabled()); await page.clock.fastForward(skip); }
    await finished(page); ok(name + '：既有實驗改在頁面內算完', /^三組模擬完成/.test(await text(page, '#status')) && page.workers().length === 0, await text(page, '#status'));
    if (!skip) { await page.goto(lab); await ready(page); ok(name + '：平台照常', /^已由 ngspice/.test(await text(page, '#status')), await text(page, '#status')); }
    await page.context().close();
  }));
  const page = await open(390); await page.addInitScript(() => { const Real = window.Worker; window.Worker = class extends Real { constructor(...args) { super(...args); (window.made ??= []).push(this); } }; });
  await page.goto(labs + 'dynamic-stack-sizing/'); const before = await runStack(page);
  await page.evaluate(() => window.made[0].dispatchEvent(new ErrorEvent('error', {message: 'idle', cancelable: true}))); const after = await runStack(page);
  ok('閒置時壞掉：下一次重新啟動且結果相同', JSON.stringify(before) === JSON.stringify(after) && await page.evaluate(() => window.made.length) === 2); await page.context().close();
  const offline = await open(390); let blocked = true; await offline.route('**/*.wasm.gz', route => blocked ? route.abort() : route.continue());
  await offline.goto(labs + 'dynamic-stack-sizing/'); await offline.click('#run'); await finished(offline); ok('下載失敗會說明，不會卡住', /未完成/.test(await text(offline, '#status')), await text(offline, '#status'));
  blocked = false; await offline.click('#run'); await offline.waitForFunction(() => /^三組模擬完成/.test(document.querySelector('#status').textContent), null, {timeout: 20000}).then(() => ok('網路恢復後再按就能算', true), () => ok('網路恢復後再按就能算', false)); await offline.context().close();
  console.log(`Worker 各種失敗：${lost.length ? '有失敗' : '通過'}`);
}
async function engines() { // 瀏覽器 Worker 與 Node 的全部網表
  const run = await startEngine('./engine.mjs'), expected = []; for (const deck of decks) expected.push(digest((await run(deck)).result));
  const page = await open(390); await page.goto(lab); await ready(page);
  const results = await page.evaluate(async ({url, list}) => { const {runDeck} = await import(url); const out = []; for (const deck of list) out.push(await runDeck(deck)); return out.map(({dataType, data}) => ({dataType, data: data.map(({name, type, values}) => ({name, type, values: values.map(value => Object.is(value, -0) ? '-0' : value)}))})); }, {url: root + '/courses/labs/cmos/spice-session.mjs', list: decks});
  const same = results.filter((result, index) => digest({...result, data: result.data.map(column => ({...column, values: column.values.map(value => value === '-0' ? -0 : value)}))}) === expected[index]).length;
  check('全部網表在瀏覽器 Worker 與原版引擎相同', same === decks.length, `${same}/${decks.length}`); console.log(`瀏覽器 Worker 對原版引擎：${same}/${decks.length} 逐位元相同`);
}
const jobs = [walk(1280), walk(390), walk(320), fallbacks(), engines()];
jobs.push(...[1280, 390, 320].map(existing), retreats());
for (const outcome of await Promise.allSettled(jobs)) if (outcome.status === 'rejected') check('流程中斷', false, outcome.reason.message.split('\n')[0]);
await browser.close(); server.close();
console.log(`${passed} 項通過、${failed} 項失敗`);
process.exit(failed ? 1 : 0);
