// 瀏覽器實走：node tools/elab/check-browser.mjs [截圖資料夾]。需要 Playwright。
// 1280／390／320 三種寬度，JS 開與關；反相器和批 2 前四課都走一遍，並對照舊實驗頁的讀值；另測兩個既有實驗、Worker 各種失敗、引擎下載失敗、全部網表在瀏覽器的結果。
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import http from 'node:http';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {startEngine} from '../../site/courses/labs/cmos/spice-core.mjs';
import {caseKeys, encode, flatten, resolve} from '../../site/courses/labs/elab/definition.mjs';
import {schematicSvg} from '../../site/courses/labs/elab/schematic.mjs';
import {waveform} from '../../site/courses/labs/elab/simulate.mjs';
import {waveSvg} from '../../site/courses/labs/elab/wave.mjs';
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
// 剛點連結時新頁可能還沒出來，#status 不在就繼續等，逾時才算失敗。
const ready = page => page.waitForFunction(() => /已由 ngspice|未完成|沒有啟動/.test(document.querySelector('#status')?.textContent), null, {timeout: 20000});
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

// 課文波形圖：桌面寬 480、刻度字 16；手機跟著欄寬縮：320 px 的課文欄寬 288，字是 9.6。
const sizes = page => page.evaluate(() => [...document.querySelectorAll('[data-elab] > svg')].filter(svg => svg.querySelector('[data-trace]')).map(svg => { const box = svg.getBoundingClientRect(), scale = box.width / svg.viewBox.baseVal.width; return {width: box.width, room: svg.parentElement.clientWidth, font: Math.min(...[...svg.querySelectorAll('text')].map(node => parseFloat(getComputedStyle(node).fontSize))) * scale, off: Math.abs(box.left + box.width / 2 - svg.parentElement.getBoundingClientRect().left - svg.parentElement.clientWidth / 2)}; }));
const fits = (list, count, width) => list.length === count && list.every(item => item.off < 1 && (width === 1280 ? Math.abs(item.width - 480) < .5 && Math.abs(item.font - 16) < .1 : Math.abs(item.width - Math.min(480, item.room)) < .5 && item.font >= 9.5));
async function walk(width) {
  const lost = [], ok = (name, condition, detail) => { check(name, condition, detail); if (!condition) lost.push(name); }, page = await open(width), act = selector => width < 700 ? page.tap(selector) : page.click(selector), tab = async name => { if (await page.locator(`[data-view=${name}]`).isVisible()) await act(`[data-view=${name}]`); };
  await page.goto(article);
  ok('文章兩張平台圖', await page.locator('#measured-delay svg[role=img]').count() === 2);
  ok('文章圖寬與字級', fits(await sizes(page), 2, width), JSON.stringify(await sizes(page)));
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
// 電路圖的字不能疊在一起，也不能超出圖框。現有定義全部畫過，再加三個線名長、尺寸長的電路。
async function spacing() {
  const cmos = (id, kind, d, g, s, w) => ({id, kind, d, g, s, b: kind === 'pmos' ? 'VDD' : '0', w, l: .18}), circuit = (parts, inputs) => ({v: 1, id: 'sample', title: 'sample', use: 'teach-180@1', parts, stimuli: [{id: 'VDD', p: 'VDD', dc: 1.8, supply: true}, ...inputs.map(net => ({id: 'V' + net, p: net, dc: 0}))], runs: {tran: {step: '5p', stop: '1n'}}});
  const samples = [['NAND，一個輸入接 VDD', circuit([cmos('M3', 'pmos', 'Q', 'PHIB', 'VDD', 14.536964), cmos('M4', 'pmos', 'Q', 'VDD', 'VDD', 14.536964), cmos('M5', 'nmos', 'Q', 'PHIB', 'X', 2), cmos('M6', 'nmos', 'X', 'VDD', '0', 2)], ['PHIB'])],
    ['反相器，線名長', circuit([cmos('M1', 'pmos', 'CLKOUT', 'CLKBAR', 'VDD', 2), cmos('M2', 'nmos', 'CLKOUT', 'CLKBAR', '0', 1)], ['CLKBAR'])], ['傳輸閘', circuit([cmos('MN1', 'nmos', 'YN', 'VDD', 'D', 1), cmos('MN2', 'nmos', 'YT', 'VDD', 'D', 1), cmos('MP2', 'pmos', 'YT', '0', 'D', 2)], ['D'])]];
  for (const file of readdirSync(path.join(site, 'courses/labs/elab/defs'))) { const def = JSON.parse(readFileSync(path.join(site, 'courses/labs/elab/defs', file), 'utf8')); for (const key of def.cases ? caseKeys(def) : [undefined]) samples.push([`${def.id} ${key ?? ''}`, def, key]); }
  const store = JSON.parse(readFileSync(path.join(site, 'courses/labs/elab/defs/tg-latch.json'), 'utf8')), page = await open(1280), sheets = samples.flatMap(([name, def, key]) => [Infinity, 360].map(row => [`${name} ${row === 360 ? '窄版' : '寬版'}`, schematicSvg(resolve(def, {}, key), {row}).svg]));
  sheets.push(['鎖存器閘級圖，課文版', schematicSvg(resolve(store, {}, 'hold'), store.figures.circuit).svg], ['鎖存器閘級圖，漏電', schematicSvg(resolve(store, {}, 'leak'), {gates: true}).svg]);
  for (const id of ['nor2', 'aoi21', 'oai21', 'aoi22', 'oai31']) { const def = JSON.parse(readFileSync(path.join(site, 'courses/labs/elab/defs', id + '.json'), 'utf8')); for (const [name, spec] of Object.entries(def.figures)) sheets.push([`導通狀態圖 ${id} ${name}`, schematicSvg(resolve(def), {...spec, row: 360}).svg]); }
  const share = JSON.parse(readFileSync(path.join(site, 'courses/labs/elab/defs/charge-sharing.json'), 'utf8')); for (const name of ['wiring', 'keeper']) sheets.push([`電荷分享 ${name}`, schematicSvg(resolve(share, {}, share.figures[name].case), {...share.figures[name], row: 360}).svg]);
  const sides = JSON.parse(readFileSync(path.join(site, 'courses/labs/elab/defs/footed.json'), 'utf8')), both = await waveform(resolve(sides)); sheets.push(['有無底部開關 接線', schematicSvg(resolve(sides), {...sides.figures.compare, row: 360}).svg], ['有無底部開關 波形', waveSvg([both], {...sides.figures.glitch, shown: 480}).svg]);
  await page.setContent(sheets.map(([, svg]) => svg.replace('max-width:100%', '')).join(''));
  const found = await page.evaluate(() => [...document.querySelectorAll('svg')].map(svg => { const frame = svg.getBoundingClientRect(), list = [...svg.querySelectorAll('text')].map(node => [node.textContent, node.getBoundingClientRect()]); return list.flatMap(([text, a], i) => [...(a.left < frame.left || a.right > frame.right || a.top < frame.top || a.bottom > frame.bottom ? [text + ' 超出'] : []), ...list.slice(i + 1).filter(([, b]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 5).map(([other]) => text + '×' + other)]); }));
  found.forEach((list, index) => check(`電路圖文字 ${sheets[index][0]}`, !list.length, list.join('、'))); await page.context().close();
  console.log(`電路圖文字：${found.some(list => list.length) ? '有失敗' : '通過'}（${sheets.length} 張）`);
}
// 課文有綁平台圖的課：課文 → 平台，每個條件的讀值，測項，返回連結，對照，改接線，JS 關閉。
const lessons = [
  {page: 'nand-nor', figures: 6, waves: 4, numbers: ['1.35', '5.2', '14.6'], labs: {nor2: {b0: 'A＝1 時的 Y 0.00 V A＝0 時的 Y 1.80 V', b1: 'A＝1 時的 Y 0.00 V A＝0 時的 Y 0.00 V'}, 'nand-order': {'a-last': '下降延遲 80.6 ps', 'b-last': '下降延遲 75.4 ps', 'a-last-cx': '下降延遲 77.5 ps', 'b-last-cx': '下降延遲 92.1 ps 輸入上升前的 X 1.35 V'}}},
  {page: 'aoi-oai', figures: 4, waves: 0, numbers: [], labs: {aoi21: {c0: 'A＝1 時的 Y 0.00 V A＝0 時的 Y 1.80 V', c1: 'A＝1 時的 Y 0.00 V A＝0 時的 Y 0.00 V'}, oai21: {c0: 'A＝1 時的 Y 1.80 V A＝0 時的 Y 1.80 V', c1: 'A＝1 時的 Y 0.00 V A＝0 時的 Y 1.80 V'}, aoi22: {split: 'A＝1 時的 Y 1.80 V A＝0 時的 Y 1.80 V', pair: 'A＝1 時的 Y 0.00 V A＝0 時的 Y 1.80 V'}, oai31: {d0: 'A＝1 時的 Y 1.80 V A＝0 時的 Y 1.80 V', d1: 'A＝1 時的 Y 0.00 V A＝0 時的 Y 1.80 V'}}},
  {page: 'pseudo-nmos', figures: 2, waves: 1, numbers: ['0.093', '74.83', '0.191', '149.11', '0.413', '295.75', '149.11'], labs: {'pseudo-nmos': {'': 'A＝1.8 V 時的 Y 0.191 V A＝1.8 V 時的供電電流 149.11 µA'}}},
  {page: 'level-shifter', figures: 2, numbers: ['0.133', '1.794', '39.75', '3.18', '1.785', '1.800', '12.71', '1.699', '3.661'], labs: {'level-shifter': {v100: 'Y 上穿 1.62 V 1.699 ns Y 下穿 0.18 V 3.661 ns', v055: 'Y 上穿 1.62 V 沒有跨越 Y 下穿 0.18 V 沒有跨越'}}},
  {page: 'dynamic-charge-sharing', figures: 14, waves: 5, numbers: ['1.080', '1.080', '1.237', '1.799', '58.7', '96.5', '67.8', '108.7', '12.2', '1.800', '0.154', '0', '193'], labs: {'weak-pullup': {'': '7.4 ns 的 Out 1.129 V 7.4 ns 的 X 1.119 V 8.8 ns 的 Out 1.296 V'}, 'footed-sizing': {inv: 'A＝0 評估後的 Y 1.800 V A＝1 評估後的 Y 0.000 V', nand: 'A＝1、B＝0 評估後的 Y 1.800 V A＝1、B＝1 評估後的 Y 0.000 V', nor: 'A＝0、B＝0 評估後的 Y 1.800 V A＝0、B＝1 評估後的 Y 0.000 V'}, 'split-keeper': {'': '1.8 ns 的 XA 1.800 V 1.8 ns 的 YA 0.000 V 1.8 ns 的 XB 1.800 V 1.8 ns 的 YB 0.000 V'}, footed: {'': '2 ns 的 Y1（有底部開關） 1.800 V 2 ns 的 Y2（無底部開關） 0.154 V 2 ns 的 MP1 電流 0 µA 2 ns 的 MP2 電流 193 µA'}, 'charge-sharing': {hold: '最低的 D 1.080 V 4.8 ns 的 D 1.080 V', 'hold-keeper': '最低的 D 1.237 V 4.8 ns 的 D 1.799 V', pull: 'A 到 D 的延遲 58.7 ps A 到 O 的延遲 96.5 ps', 'pull-keeper': 'A 到 D 的延遲 67.8 ps A 到 O 的延遲 108.7 ps'}}},
  {page: 'domino-cascade', figures: 1, numbers: ['1.53', '0.93', '0.07'], labs: {'domino-fig927': {'': '1.055 ns 的 X 1.53 V 1.055 ns 的 Y 0.93 V 4.8 ns 的 Y 0.07 V'}, 'domino-fig928': {'abc-high': '4.8 ns 的 X 1.800 V 4.8 ns 的 Y 0.000 V 4.8 ns 的 Z 1.800 V', 'c-low': '4.8 ns 的 Y 1.800 V 4.8 ns 的 Z 0.000 V'}, 'domino-cascade': {direct: '1.8 ns 的 D2 0.000 V 4.8 ns 的 D2 0.000 V', buffered: '1.8 ns 的 D2 1.800 V 4.8 ns 的 D2 0.000 V', idle: '1.8 ns 的 D2 1.800 V 4.8 ns 的 D2 1.800 V'}}},
  {page: 'interconnect-coupling', figures: 1, numbers: ['17.26 ps', '41.59 ps', '58.85 ps'], labs: {'line-coupling': {same: 'A 到 Y 的延遲 17.26 ps 最低的 Y 0.000 V', quiet: 'A 到 Y 的延遲 41.59 ps 最低的 Y 0.000 V', opposite: 'A 到 Y 的延遲 58.85 ps 最低的 Y -0.560 V'}}},
  {page: 'branched-gate-sizing', figures: 1, numbers: ['218.94 ps', '133.38 ps'], labs: {'branch-sizing': {unit: 'A 到 Y 的延遲 218.94 ps', equal: 'A 到 Y 的延遲 133.38 ps'}}},
  {page: 'transmission-gate-mux', figures: 4, waves: 2, numbers: ['1.32 V', '1.80 V'], labs: {'pass-gate': {'': '3 ns 的 YN 1.32 V 3 ns 的 YT 1.80 V 6 ns 的 YN 0.00 V 6 ns 的 YT 0.00 V'}, 'tg-mux2': {d01: '2 ns 的 Y 0.00 V 5 ns 的 Y 1.80 V', d10: '2 ns 的 Y 1.80 V 5 ns 的 Y 0.00 V'}}},
  {page: 'static-transmission-gate-latch', figures: 2, waves: 1, numbers: ['2.000 ns', '0.600 ns', '2.400 ns', '1.800 V', '0.000 V', '1.800 V'], labs: {'tg-latch': {hold: '1 ns 的 Q 1.800 V 2.8 ns 的 D 0.000 V 2.8 ns 的 X 1.800 V 2.8 ns 的 Q 1.800 V', leak: '2.8 ns 的 X 1.778 V 2.8 ns 的 Q 1.800 V'}}},
];
async function lesson(item, width) {
  const lost = [], ok = (name, condition, detail) => { name = `${item.page} ${width}px ${name}`; check(name, condition, detail); if (!condition) lost.push(name); };
  const url = `${root}/digital-integrated-circuits/${item.page}/`, seen = page => page.evaluate(() => [...document.querySelectorAll('[data-elab-value]')].map(node => node.textContent)), page = await open(width), act = selector => width < 700 ? page.tap(selector) : page.click(selector), tab = async name => { if (await page.locator(`[data-view=${name}]`).isVisible()) await act(`[data-view=${name}]`); };
  const squeeze = async where => { const extra = await overflow(page); ok(where + '橫溢', extra <= 0, extra); };
  await page.goto(url);
  ok('課文圖都看得到', await page.locator('[data-elab] > svg[role=img]:visible').count() === item.figures, await page.locator('[data-elab] > svg[role=img]:visible').count());
  ok('課文圖寬與字級', fits(await sizes(page), item.waves ?? item.figures, width), JSON.stringify(await sizes(page)));
  ok('課文數字', String(await seen(page)) === String(item.numbers), await seen(page)); await squeeze('課文');
  if (shots) for (const [index, figure] of (await page.locator('[data-elab]').all()).entries()) await figure.screenshot({path: path.join(shots, `${item.page}-figure${index + 1}-${width}.png`)});
  for (const [id, cases] of Object.entries(item.labs)) {
    await page.goto(url); await page.locator(`.elab-open a[href*="def=${id}&"]`).first().click(); await ready(page);
    ok(id + ' 從課文進得來', page.url().includes('def=' + id) && /^已由 ngspice/.test(await text(page, '#status')), page.url() + await text(page, '#status'));
    const keys = Object.keys(cases), old = new Set();
    for (const key of keys) {
      if (key) { await page.selectOption('#case', key); await page.waitForTimeout(50); await ready(page); }
      await tab('wave'); const got = (await text(page, '#measures')).replace(/\s+/g, ' ');
      ok(`${id} ${key} 讀值`, got.includes(cases[key]), got); await squeeze(`${id} ${key} 波形`); await snap(page, `${id}-${key || 'only'}-wave-${width}`);
      old.add(await page.locator('#old').getAttribute('href'));
      await tab('test'); await act('#test'); await page.waitForFunction(() => /／/.test(document.querySelector('#verdict').textContent));
      ok(`${id} ${key} 測項`, /^(\d+)／\1 通過$/.test(await text(page, '#verdict')), await text(page, '#verdict') + await text(page, '#tests')); await squeeze(`${id} ${key} 測試`);
      await tab('sch'); await page.waitForTimeout(50); ok(`${id} ${key} 電路圖`, await page.locator('#schematic svg').isVisible() && !/\d{5}/.test(await text(page, '#schematic'))); await squeeze(`${id} ${key} 電路`); await snap(page, `${id}-${key || 'only'}-sch-${width}`);
    }
    if (['charge-sharing', 'footed-sizing', 'tg-mux2', 'nor2', 'aoi21', 'oai21', 'aoi22', 'oai31'].includes(id)) ok(id + ' 舊實驗連結跟著條件換', old.size === keys.length, [...old].join());
    await tab('lay'); ok(id + ' 版圖有圖或說明原因', await page.locator('#layout svg').isVisible() || /級|閘極/.test(await text(page, '#layout')), await text(page, '#layout')); await squeeze(id + ' 版圖');
    const last = keys.at(-1);
    if (last) {
      const names = await page.locator('#case option').evaluateAll(list => Object.fromEntries(list.map(node => [node.value, node.textContent])));
      await page.reload(); await ready(page); ok(id + ' 重新整理後條件還在', await page.locator('#case').inputValue() === last, page.url());
      await tab('wave'); await act('#pin'); await page.selectOption('#case', keys[0]); await page.waitForTimeout(50); await ready(page);
      const labels = await page.locator('#wave svg text').allTextContents(); ok(id + ' 兩個條件疊圖', [last, keys[0]].every(key => labels.some(label => label.includes(names[key]))) && await page.locator('#wave svg').evaluate(svg => { const [low, high] = ['0.0', '1.8'].map(value => [...svg.querySelectorAll('text')].find(node => node.textContent === value).getBoundingClientRect().top); return low - high > 100; }) && /對照/.test(await text(page, '#measures')), labels.join('|')); await squeeze(id + ' 疊圖'); await snap(page, `${id}-compare-${width}`);
      await act('#unpin');
    }
    // 在第一個條件改一個尺寸，分享網址要能重現，還原要回到同一個條件。
    await tab('sch'); await act('#editor summary'); const width3 = page.locator('#parts [data-field=w]').first(), sized = await width3.count(), field = sized ? width3 : page.locator('#parts [data-field=value]').first(); await field.fill(sized ? '3' : '3000'); /* 沒有可直接填的寬度時，改第一個電阻或電容的值 */ await field.dispatchEvent('change'); await page.waitForTimeout(50); await ready(page);
    ok(id + ' 改完變成自訂電路', /#c=1\./.test(page.url()) && !await page.locator('#cases').isVisible() && /^已由/.test(await text(page, '#status')), page.url().slice(-80) + await text(page, '#status')); await squeeze(id + ' 編輯');
    const other = await page.context().newPage(); await other.goto(page.url()); await ready(other); ok(id + ' 分享網址重現', (sized ? /W 3 µm/ : /3000 (Ω|fF)/).test(await text(other, '#schematic').catch(() => other.locator('#schematic').textContent())) && await other.locator('#back').getAttribute('href') === await page.locator('#back').getAttribute('href')); await other.close();
    await act('#restore'); await ready(page); ok(id + ' 還原', page.url().includes('def=' + id), page.url());
    await page.click('#back'); await page.waitForLoadState(); ok(id + ' 返回課文', page.url().startsWith(url) && (!page.url().includes('#') || await page.evaluate(() => Boolean(document.getElementById(decodeURIComponent(location.hash.slice(1)))))), page.url());
  }
  ok('沒有 JS 錯誤或 404', !page.errors.length, page.errors.join('；')); await page.context().close();
  const plain = await open(width, {javaScriptEnabled: false}); await plain.goto(url);
  ok('JS 關閉：圖和數字', await plain.locator('[data-elab] > svg:visible').count() === item.figures && String(await plain.locator('[data-elab-value]').allTextContents()) === String(item.numbers)); ok('JS 關閉：橫溢', await overflow(plain) <= 0, await overflow(plain)); await plain.context().close();
  console.log(`${item.page} ${width}px：${lost.length ? '有失敗' : '通過'}`);
}
// 舊實驗頁的畫面讀值和平台對一次；舊頁有自己的程式，不經過平台。
async function oldPages() {
  let total = 0, bad = 0; const page = await open(1280), ok = (name, condition, detail) => { total++; if (!condition) bad++; check(name, condition, detail); };
  await page.goto(labs + 'nand-input-order/'); await page.click('#run'); await page.waitForFunction(() => /完成四組|Error/.test(document.querySelector('#out').textContent), null, {timeout: 20000});
  const nandText = await text(page, '#results'); for (const [cap, drive, want] of [['control', 'A', '80.6'], ['control', 'B', '75.4'], ['cap', 'A', '77.5'], ['cap', 'B', '92.1']]) ok(`舊 NAND 頁 ${drive} ${cap}`, [...nandText.matchAll(/傳播延遲 ([\d.]+) ps/g)].some(match => Number(match[1]).toFixed(1) === want), nandText);
  const wanted = {'share-floating': ['1.080 V', '1.080 V'], 'share-keeper': ['1.237 V', '1.799 V'], 'share-floating-discharge': ['58.7 ps', '96.5 ps'], 'share-keeper-discharge': ['67.8 ps', '108.7 ps'], 'domino-bare': ['0.000 V', '0.000 V'], 'domino-buffered': ['1.800 V', '0.000 V'], 'domino-buffered-idle': ['1.800 V', '1.800 V'], 'domino-fig928-abc-high': ['1.800 V', '1.800 V'], 'domino-fig928-c-low': ['1.800 V', '0.000 V']};
  for (const [id, want] of Object.entries(wanted)) {
    await page.goto(`${labs}?experiment=${id.startsWith('share') ? 'sharing' : 'domino'}&a5Case=${id}`);
    await page.waitForFunction(() => /\d (V|ps)/.test(document.querySelector('#a5-value-b')?.textContent ?? ''), null, {timeout: 20000}); const got = [await text(page, '#a5-value-a'), await text(page, '#a5-value-b')]; ok('舊頁 ' + id, String(got) === String(want), got.join());
  }
  for (const [id, want] of Object.entries({'pseudo-weak': ['0.093 V', '74.83 µA'], 'pseudo-medium': ['0.191 V', '149.11 µA'], 'pseudo-strong': ['0.413 V', '295.75 µA']})) { await page.goto(`${labs}?experiment=pseudo&a5Case=${id}`); await page.waitForFunction(() => /\d µA/.test(document.querySelector('#a5-value-b')?.textContent ?? ''), null, {timeout: 20000}); const got = [await text(page, '#a5-value-a'), await text(page, '#a5-value-b')]; ok('舊頁 ' + id, String(got) === String(want), got.join()); }
  await page.goto(labs + '?experiment=domino&a5Case=domino-fig927-fixed'); await page.waitForFunction(() => /\d V/.test(document.querySelector('#a5-value-b')?.textContent ?? ''), null, {timeout: 20000}); ok('舊頁 domino-fig927-fixed', parseFloat(await text(page, '#a5-value-a')).toFixed(2) === '0.07' && await text(page, '#a5-value-b') === '1.800 V', await text(page, '#a5-value-a'));
  await page.goto(labs + '?experiment=level-shifter'); await page.waitForFunction(() => /1\.699/.test(document.querySelector('#c-readings')?.textContent ?? ''), null, {timeout: 20000}); ok('舊位準頁 1.0 V', /39\.75/.test(await text(page, '#c-readings')));
  await page.selectOption('#c-case', 'level-weak'); await page.waitForFunction(() => /未跨越/.test(document.querySelector('#c-readings').textContent), null, {timeout: 20000}); ok('舊位準頁 0.55 V', /1\.785 V ／ 0\.000 V/.test(await text(page, '#c-readings')) && /3\.18/.test(await text(page, '#c-readings')), await text(page, '#c-readings'));
  for (const [name, wants] of Object.entries({coupling: {same: '17.26', quiet: '41.59', opposite: '58.85'}, sizing: {unit: '218.94', 'equal-effort': '133.38'}})) {
    await page.goto(`${labs}?experiment=${name}`);
    for (const [key, want] of Object.entries(wants)) { await page.selectOption('#a4-case', key); const found = await page.waitForFunction(want => document.querySelector('#a4-delay')?.textContent.includes(want), want, {timeout: 20000}).then(() => true, () => false); ok(`舊頁 ${name} ${key}`, found, await text(page, '#a4-delay')); }
  }
  for (const [query, box, want] of [['pass-gate&passAt=3', '#device-tests-nm', '1.3167 V'], ['pass-gate&passAt=3', '#device-tests-tg', '1.80'], ['tg-mux&muxInputs=01&muxS=0', '#device-tests-mux-reading', '讀值 0.00'], ['tg-mux&muxInputs=01&muxS=1', '#device-tests-mux-reading', '讀值 1.80'], ['tg-mux&muxInputs=10&muxS=0', '#device-tests-mux-reading', '讀值 1.80']]) {
    await page.goto(`${labs}?experiment=${query}`); const found = await page.waitForFunction(({box, want}) => document.querySelector(box)?.textContent.includes(want), {box, want}, {timeout: 20000}).then(() => true, () => false); ok(`舊頁 ${query} ${box}`, found, await text(page, box));
  }
  for (const [query, want] of [['nor&bits=00', 1], ['nor&bits=01', 0], ['aoi&bits=110', 0], ['oai&bits=110', 1], ['aoi&bits=111', 0], ['oai&bits=101', 0], ['aoi22&bits=1010', 1], ['aoi22&bits=0011', 0], ['oai31&bits=1110', 1], ['oai31&bits=0011', 0]]) { await page.goto(`${labs}?preset=${query}`); const found = await page.waitForFunction(want => document.querySelector('#staticY')?.textContent === 'Y＝' + want, want, {timeout: 20000}).then(() => true, () => false); ok(`舊頁 ${query}`, found, await text(page, '#staticY')); }
  await page.goto(labs + '?experiment=latch&condition=hold'); const held = await page.waitForFunction(() => /D 0\.000 V ／ Q 1\.800 V/.test(document.querySelector('#latch-status')?.textContent), null, {timeout: 20000}).then(() => true, () => false); ok('舊頁 latch hold', held, await text(page, '#latch-status'));
  await page.context().close(); console.log(`舊實驗頁讀值：${bad ? '有失敗' : '通過'}（${total} 組條件）`);
}
// 鎖存器：圖上的回授線跟著電壓變色；剪掉回授後，有漏電的條件要測不過。
async function feedback(width) {
  const lost = [], ok = (name, condition, detail) => { name = `回授 ${width}px ${name}`; check(name, condition, detail); if (!condition) lost.push(name); }, page = await open(width), tab = async name => { if (await page.locator(`[data-view=${name}]`).isVisible()) await page.click(`[data-view=${name}]`); };
  const def = JSON.parse(readFileSync(path.join(site, 'courses/labs/elab/defs/tg-latch.json'), 'utf8')), cut = flatten(def, 'leak'); Object.assign(cut.parts.find(part => part.id === 'MNFB'), {g: '0'}); Object.assign(cut.parts.find(part => part.id === 'MPFB'), {g: 'VDD'});
  await page.goto(`${lab}?def=tg-latch&case=hold`); await ready(page); await tab('sch');
  const colours = async ns => { await page.locator('#cursor').evaluate((node, value) => { node.value = value; node.dispatchEvent(new Event('input', {bubbles: true})); }, ns); await page.waitForTimeout(80); return page.evaluate(() => Object.fromEntries(['X', 'XB', 'FB', 'D'].map(net => [net, [...new Set([...document.querySelectorAll(`#schematic [data-net="${net}"]`)].map(node => node.getAttribute('stroke')))]]))); };
  const top = await page.locator('#cursor').evaluate(node => Number(node.max)), early = await colours(0), late = await colours(Math.round(top * 2.8 / 3.4));
  ok('同一條線同色', [early, late].every(set => Object.values(set).every(list => list.length === 1)), JSON.stringify([early, late]));
  ok('2.8 ns 時 X 和回授端同為高、D 已降低', late.X[0] === late.FB[0] && late.X[0] === early.XB[0] && late.D[0] === early.D[0] && late.X[0] !== late.D[0], JSON.stringify([early, late]));
  await page.goto('about:blank'); await page.goto(`${lab}#c=${await encode(cut)}`); await ready(page); await tab('test'); await page.click('#test'); await page.waitForFunction(() => /／/.test(document.querySelector('#verdict').textContent));
  ok('剪掉回授會被抓到', /^1／2/.test(await text(page, '#verdict')) && /2\.8 ns 的 X應在 1\.7～1\.81 V/.test(await text(page, '#tests')), await text(page, '#verdict') + await text(page, '#tests')); ok('沒有 JS 錯誤或 404', !page.errors.length, page.errors.join('；'));
  await page.context().close(); console.log(`回授 ${width}px：${lost.length ? '有失敗' : '通過'}`);
}
// 導通狀態圖只給文章用：讀者在平台拿掉或改接輸入時，不能被它擋住。手機上圖裡的 ON／OFF 也要看得清楚。
async function switchState(width) {
  const lost = [], ok = (name, condition, detail) => { name = `導通圖 ${width}px ${name}`; check(name, condition, detail); if (!condition) lost.push(name); }, page = await open(width);
  for (const [name, count] of [['nand-nor', 2], ['aoi-oai', 4]]) {
    await page.goto(`${root}/digital-integrated-circuits/${name}/`); const found = await page.evaluate(() => [...document.querySelectorAll('[data-elab] > svg')].filter(svg => svg.querySelector('[data-on]')).map(svg => { const box = svg.getBoundingClientRect(), scale = box.width / svg.viewBox.baseVal.width; return {width: box.width, font: Math.min(...[...svg.querySelectorAll('text')].map(node => parseFloat(getComputedStyle(node).fontSize))) * scale}; }));
    ok(name + ' 圖數與字級', found.length === count && found.every(item => item.width <= 480.5 && item.font >= 10), JSON.stringify(found));
  }
  // 圖說的四個圖檔直接打開：要是平台圖，不能是壞檔，而且剛好滿版。手機沒有 viewport 設定時版面是 980 px，再整頁縮到螢幕寬，所以和版面寬比。
  await page.goto(`${root}/digital-integrated-circuits/aoi-oai/`); const linked = await page.locator('figcaption a[href$=".svg"]').evaluateAll(list => list.map(node => node.href)); ok('圖說連到四個圖檔', linked.length === 4 && new Set(linked).size === 4, linked.join());
  for (const url of linked) { await page.goto(url); const shape = await page.evaluate(() => { const box = document.documentElement.getBoundingClientRect(); return {tag: document.documentElement.tagName, width: box.width, page: innerWidth, on: document.querySelectorAll('[data-on]').length, y: [...document.querySelectorAll('text')].filter(node => /^Y＝[01]$/.test(node.textContent)).length}; }); ok('圖檔 ' + url.split('/').pop(), shape.tag === 'svg' && Math.abs(shape.width - shape.page) < 1 && shape.on === 4 && shape.y === 1, JSON.stringify(shape)); }
  await page.goto(`${lab}?def=nor2&case=b0`); await ready(page); if (await page.locator('[data-view=sch]').isVisible()) await page.click('[data-view=sch]'); await page.click('#editor summary');
  const pick = page.locator('#parts [data-source] [data-source-net]').last(); await pick.selectOption('A').catch(() => {}); ok('兩個訊號接同一條線仍會說明', /同一條線/.test(await text(page, '#picked')), await text(page, '#picked'));
  const before = await page.locator('#parts [data-source]').count(); await page.locator('#parts [data-source]').last().locator('button').last().click(); await page.waitForTimeout(50);
  ok('可以拿掉 B 的訊號', await page.locator('#parts [data-source]').count() === before - 1 && !/沒有套用/.test(await text(page, '#picked')), await text(page, '#picked')); ok('沒有 JS 錯誤或 404', !page.errors.length, page.errors.join('；'));
  await page.context().close(); console.log(`導通圖 ${width}px：${lost.length ? '有失敗' : '通過'}`);
}
// 即時互動（三課試點）：邊拖邊算、滑過或點導線讀數、鍵盤讀數、電流方向、停住動畫、減少動態。其他電路維持原樣。
const spotOf = (page, x, y) => page.evaluate(async ([x, y]) => { const at = () => new DOMPoint(x, y).matrixTransform(document.querySelector('#schematic svg').getScreenCTM()); scrollBy(0, at().y - 330); await new Promise(requestAnimationFrame); const {x: a, y: b} = at(); return [a, b]; }, [x, y]);
const drift = page => page.evaluate(async () => { const all = [...document.querySelectorAll('#schematic .flow')].filter(path => path.getAttribute('stroke') !== 'none'), read = () => all.map(path => Number(path.getAttribute('stroke-dashoffset'))), before = read(); for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); return read().map((value, i) => { const move = ((value - before[i]) % 13 + 19.5) % 13 - 6.5; return [all[i].dataset.flow ?? all[i].dataset.along, Math.abs(move) < .01 ? 0 : -Math.sign(move)]; }); });
const pilots = [{id: 'tg-mux2', at: [218, 470], wire: /^Y　0\.\d{3} V\s+這一段 \d{3} µA，往上$/, body: [119, 552], part: /^MP1\s+\d{3} µA，D1 → Y$/, param: 'CL', to: 60}, {id: 'line-coupling', at: [80, 104], wire: /^RD\s+\d{3} µA，A → Y$/, body: [146, 152], part: /^CG\s+\d{3} µA，Y → 地$/, param: 'CC', to: 30}, {id: 'pseudo-nmos', at: [92, 42], wire: /^VDD　1\.800 V\s+這一段 149 µA，往下$/, body: [76, 188], part: /^MN1\s+149 µA，Y → 地$/, param: 'WP', to: 1}];
async function live(width) {
  const lost = [], ok = (name, condition, detail) => { name = `即時互動 ${width}px ${name}`; check(name, condition, detail); if (!condition) lost.push(name); }, rates = [];
  for (const pilot of pilots) {
    const page = await open(width), tab = async name => { if (await page.locator(`[data-view=${name}]`).isVisible()) await page.click(`[data-view=${name}]`); }, said = () => page.locator('#probe').innerText(), {id} = pilot, touch = width < 700;
    await page.goto(`${lab}?def=${id}`); await ready(page);
    for (const [at, want, name] of [[pilot.at, pilot.wire, '導線讀數'], [pilot.body, pilot.part, '元件讀數']]) { const spot = await spotOf(page, ...at); touch ? await page.touchscreen.tap(...spot) : await page.mouse.move(...spot); await page.waitForTimeout(40); ok(`${id} ${name}`, want.test(await said()), await said()); const box = await page.locator('#probe').boundingBox(); ok(`${id} ${name}在畫面內`, box && box.x >= 0 && box.x + box.width <= width, JSON.stringify(box)); }
    if (!touch) { await page.mouse.move(5, 5); ok(id + ' 移開就收起', !await page.locator('#probe').isVisible()); }
    // 動畫：每一條都在動，停住後都不動，再按又動。
    const moving = await drift(page); ok(id + ' 電流在流', moving.length > 3 && moving.every(([, way]) => way), JSON.stringify(moving)); if (id === 'pseudo-nmos') ok('偽 NMOS 兩顆同方向往下', moving.filter(([name]) => /^M/.test(name)).every(([, way]) => way === 1), JSON.stringify(moving));
    await page.click('#flow'); ok(id + ' 可以停住', /^播放/.test(await text(page, '#flow')) && (await drift(page)).every(([, way]) => !way)); await page.click('#flow'); ok(id + ' 可以再播', (await drift(page)).every(([, way]) => way));
    // 鍵盤逐一讀，讀到每個元件；Escape 收起。
    await page.focus('#schematic'); const heard = []; for (let i = 0; i < 40; i++) { await page.keyboard.press('ArrowRight'); heard.push(await text(page, '#spoken')); } const parts = await page.locator('#parts fieldset[data-index] legend').evaluateAll(list => list.map(node => node.textContent.split(' ')[0])); ok(id + ' 鍵盤讀得到每個元件和導線', parts.every(name => heard.some(line => line.startsWith(name + '，'))) && heard.some(line => / V，/.test(line)), heard.slice(0, 20).join('|')); await page.keyboard.press('Escape'); ok(id + ' Escape 收起', !await page.locator('#probe').isVisible());
    // 連續拖一秒（機器忙時最多拖五秒，等到五次更新）：途中就更新，網址不狂寫，停手後和直接開那個參數的頁面完全相同。
    await tab('wave'); await page.click('#pin'); const ride = await page.evaluate(async ([key, to]) => { const input = document.querySelector('#p-' + key), from = Number(input.min), host = document.querySelector('#wave'); let drawn = 0, written = 0; const keep = history.replaceState.bind(history); history.replaceState = (...args) => { written++; keep(...args); }; const watch = new MutationObserver(() => drawn++); watch.observe(host, {childList: true}); const start = performance.now(); let gone = 0; while ((gone = performance.now() - start) < 1000 || drawn < 5 && gone < 5000) { input.value = from + (to - from) * (gone % 1000) / 1000; input.dispatchEvent(new Event('input', {bubbles: true})); await new Promise(requestAnimationFrame); } input.value = to; input.dispatchEvent(new Event('input', {bubbles: true})); const during = written; watch.disconnect(); return {drawn, rate: Math.round(drawn * 1000 / gone), during, status: document.querySelector('#status').textContent, locked: document.querySelector('#csv').disabled && document.querySelector('#pin').disabled}; }, [pilot.param, pilot.to]);
    rates.push(`${id} ${ride.rate}`); ok(id + ' 拖動途中就更新', ride.drawn >= 5, JSON.stringify(ride)); ok(id + ' 拖動時不寫網址、狀態只說一次', ride.during === 0 && ride.status === '正在跟著滑桿更新…' && ride.locked, JSON.stringify(ride)); await ready(page);
    ok(id + ' 停手後網址帶新參數', page.url().includes(`${pilot.param}=${pilot.to}`), page.url()); ok(id + ' 對照還在', /對照/.test(await text(page, '#measures')) || id === 'tg-mux2', await text(page, '#measures')); await page.click('#unpin');
    const [end, deck] = [await text(page, '#measures'), await page.locator('#deck').textContent()], fresh = await page.context().newPage(); await fresh.goto(page.url()); await ready(fresh); ok(id + ' 和重新開頁相同', end === await text(fresh, '#measures') && deck === await fresh.locator('#deck').textContent(), end); await fresh.close();
    await tab('test'); await page.click('#test'); await page.waitForFunction(() => /／/.test(document.querySelector('#verdict').textContent)); ok(id + ' 測項全過', /^(\d+)／\1 通過/.test(await text(page, '#verdict')), await text(page, '#verdict')); ok(id + ' 橫溢', await overflow(page) <= 0, await overflow(page)); ok(id + ' 沒有 JS 錯誤或 404', !page.errors.length, page.errors.join('；')); await tab('sch'); await snap(page, `live-${id}-${width}`); await page.context().close();
  }
  const calm = await open(width, {reducedMotion: 'reduce'}); await calm.goto(`${lab}?def=pseudo-nmos`); await ready(calm); ok('減少動態時預設不動', /^播放/.test(await text(calm, '#flow')) && (await drift(calm)).every(([, way]) => !way)); await calm.context().close();
  // 沒開的電路：沒有新按鈕，原本的播放照舊，PMOS 電流改成由 VDD 往下。
  const plain = await open(width); await plain.goto(lab); await ready(plain); ok('其他電路不變', !await plain.locator('#touch').isVisible() && await plain.locator('#schematic').getAttribute('tabindex') === null); const way = await plain.evaluate(async () => { const cursor = document.querySelector('#cursor'), mp = document.querySelector('[data-flow=MP1]'), seen = []; for (let i = 0; i <= 1000; i += 2) { cursor.value = i; cursor.dispatchEvent(new Event('input', {bubbles: true})); if (mp.getAttribute('stroke') !== 'none') { document.querySelector('#play').click(); for (let k = 0; k < 4; k++) { await new Promise(requestAnimationFrame); seen.push(Number(mp.getAttribute('stroke-dashoffset'))); } document.querySelector('#play').click(); break; } } return seen; }); ok('反相器播放時 PMOS 電流往下', way.length === 4 && way.at(-1) < 0, way.join()); await plain.context().close();
  console.log(`即時互動 ${width}px：${lost.length ? '有失敗' : '通過'}（拖動時每秒更新 ${rates.join('、')} 次）`);
}
// 有無底部開關：課文圖左右並排、字夠大；平台寫明 27 °C，拉寬度和播放照常，舊實驗頁讀值相同。
// 電荷分享其餘圖位：桌面並排、手機往下排，字夠大；拉長弱上拉、縮短限流管後讀值和圖跟著變，舊實驗頁讀值相同。
async function spare(width) {
  const lost = [], ok = (name, condition, detail) => { name = `電荷分享其餘圖位 ${width}px ${name}`; check(name, condition, detail); if (!condition) lost.push(name); }, page = await open(width), tab = async name => { if (await page.locator(`[data-view=${name}]`).isVisible()) await page.click(`[data-view=${name}]`); };
  await page.goto(`${root}/digital-integrated-circuits/dynamic-charge-sharing/`); const box = ids => page.evaluate(ids => ids.map(id => { const svg = document.querySelector(`figure[data-elab="${id}"] > svg`), {left, right, top, bottom, width} = svg.getBoundingClientRect(), outer = svg.closest('figure[data-reader-visual]').getBoundingClientRect(); return {left, right, top, bottom, width, inside: left >= outer.left - 1 && right <= outer.right + 1, font: Math.min(...[...svg.querySelectorAll('text')].map(node => parseFloat(getComputedStyle(node).fontSize))) * width / svg.viewBox.baseVal.width}; }), ids);
  const beside = (a, b) => Math.abs(a.top - b.top) < 1 && b.left >= a.right - .5, under = (a, b) => b.top >= a.bottom;
  const gates = await box(['inv', 'nand', 'nor'].map(key => 'footed-sizing#' + key)), keepers = await box(['split-keeper#single', 'split-keeper#series']), [weak] = await box(['weak-pullup#wiring']), all = [...gates, ...keepers, weak];
  ok('接線圖字級與範圍', all.every(item => item.inside && item.font >= 10), JSON.stringify(all.map(item => [Math.round(item.width), item.font.toFixed(2), item.inside])));
  ok('三種閘的排法', beside(gates[0], gates[1]) && (width === 1280 ? beside(gates[1], gates[2]) : under(gates[1], gates[2])), JSON.stringify(gates)); ok('兩種 keeper 的排法', (width === 1280 ? beside : under)(...keepers), JSON.stringify(keepers));
  await page.goto(`${lab}?def=weak-pullup&view=wave`); await ready(page); const weakest = async () => Number(/8\.8 ns 的 Out (\d\.\d+) V/.exec((await text(page, '#measures')).replace(/\s+/g, ' '))?.[1]), first = await weakest(); await slide(page, 'LW', 1); const strong = await weakest(); ok('弱上拉縮短，補得比較多', first === 1.296 && strong > first + .1, `${first} ${strong}`); await tab('sch'); ok('圖上的長度跟著變', /L 1 µm/.test(await page.locator('#schematic').textContent()));
  await page.goto(`${lab}?def=split-keeper&view=wave`); await ready(page); await tab('sch'); const drawing = await page.locator('#schematic').textContent(); ok('平台畫出兩種 keeper 的長度', /L 1\.8 µm/.test(drawing) && /L 1\.62 µm/.test(drawing), drawing); await slide(page, 'LB', .5); ok('限流長度跟著變', /L 0\.5 µm/.test(await page.locator('#schematic').textContent())); const extra = await overflow(page); ok('橫溢', extra <= 0, extra);
  await page.goto(`${labs}weak-pullup-sharing/`); await page.click('#run'); await page.waitForFunction(() => /游標|未能完成/.test(document.querySelector('#status').textContent), null, {timeout: 30000}); const old = await text(page, '#status'); ok('舊弱上拉頁讀值', /Out 1\.129、X 1\.1(19|20) V/.test(old), old);
  await page.goto(`${labs}enhanced-keeper/`); await page.waitForFunction(() => /均再現|未完成/.test(document.querySelector('#status').textContent), null, {timeout: 30000}); const kept = (await text(page, '#samples')).replace(/\s+/g, ' '); ok('舊 keeper 頁讀值', /1\.8 1\.800 -?0\.000 1\.800 -?0\.000 1\.800 -?0\.000/.test(kept), kept);
  ok('沒有 JS 錯誤或 404', !page.errors.length, page.errors.join('；')); await page.context().close(); console.log(`電荷分享其餘圖位 ${width}px：${lost.length ? '有失敗' : '通過'}`);
}
async function footed(width) {
  const lost = [], ok = (name, condition, detail) => { name = `底部開關 ${width}px ${name}`; check(name, condition, detail); if (!condition) lost.push(name); }, page = await open(width), tab = async name => { if (await page.locator(`[data-view=${name}]`).isVisible()) await page.click(`[data-view=${name}]`); };
  await page.goto(`${root}/digital-integrated-circuits/dynamic-charge-sharing/`); const look = await page.locator('figure[data-elab="footed#compare"] > svg').evaluate(svg => { const box = svg.getBoundingClientRect(), at = text => [...svg.querySelectorAll('text')].find(node => node.textContent === text).getBoundingClientRect(); return {width: box.width, font: Math.min(...[...svg.querySelectorAll('text')].map(node => parseFloat(getComputedStyle(node).fontSize))) * box.width / svg.viewBox.baseVal.width, level: Math.abs(at('有底部開關').top - at('無底部開關').top), apart: at('無底部開關').left - at('有底部開關').right}; });
  ok('左右並排、字級', look.width <= 480.5 && look.font >= 10 && look.level < 1 && look.apart > 20, JSON.stringify(look)); const rows = await page.locator('figure[data-elab="footed#glitch"] > svg text').allTextContents(); ok('六列名稱與單位', ['φ', 'A', 'Y有', 'Y無', 'I有', 'I無', '200', '電壓（V）、電流（µA）'].every(item => rows.includes(item)), rows.join());
  await page.goto(`${lab}?def=footed&view=wave`); await ready(page); ok('寫明 27 °C', /27 °C/.test(await page.locator('#process').textContent()), await page.locator('#process').textContent());
  await page.locator('#cursor').evaluate(node => { node.value = 250; node.dispatchEvent(new Event('input', {bubbles: true})); }); await tab('sch'); const live = await text(page, '#live'); ok('2 ns 的即時讀數', /Y1 1\.80 V、Y2 0\.15 V/.test(live) && /MP1 0\.0 µA/.test(live) && /MP2 193 µA、MN2 193 µA/.test(live), live);
  await tab('wave'); await slide(page, 'WP', 1.3); const wider = (await text(page, '#measures')).replace(/\s+/g, ' '), amps = Number(/MP2 電流 (\d+) µA/.exec(wider)?.[1]); ok('預充 PMOS 加寬，直通電流變大', amps > 340 && amps < 400 && /MP1 電流 0 µA/.test(wider), wider); const extra = await overflow(page); ok('橫溢', extra <= 0, extra);
  await page.goto(`${labs}footed-unfooted/`); await page.click('#run'); await page.waitForFunction(() => /取樣點通過|未完成/.test(document.querySelector('#status').textContent), null, {timeout: 30000}); const old = await page.locator('#samples tbody tr').nth(1).innerText(); ok('舊實驗頁讀值', /1\.800\s+0\.154\s+-?0\.000\s+192\.9/.test(old), old);
  ok('沒有 JS 錯誤或 404', !page.errors.length, page.errors.join('；')); await page.context().close(); console.log(`底部開關 ${width}px：${lost.length ? '有失敗' : '通過'}`);
}
// 電荷分享的兩張接線圖：手機字級、回授線看得到，原尺寸圖打得開。
async function wiring(width) {
  const lost = [], ok = (name, condition, detail) => { name = `電荷分享接線 ${width}px ${name}`; check(name, condition, detail); if (!condition) lost.push(name); }, page = await open(width), looks = svg => { const box = svg.getBoundingClientRect(), line = svg.querySelector('[data-feedback]'), rect = line?.getBoundingClientRect(); return {tag: document.documentElement.tagName, width: box.width, page: innerWidth, font: Math.min(...[...svg.querySelectorAll('text')].map(node => parseFloat(getComputedStyle(node).fontSize))) * box.width / svg.viewBox.baseVal.width, green: line && getComputedStyle(line).stroke, inside: rect && rect.left > box.left && rect.right < box.right && rect.width > box.width / 4}; };
  await page.goto(`${root}/digital-integrated-circuits/dynamic-charge-sharing/`); const found = await page.locator('figure.figure-full-column[data-elab] > svg').evaluateAll((list, source) => list.map(new Function('return ' + source)()), looks.toString());
  ok('兩張圖的寬度與字級', found.length === 2 && found.every(item => item.width <= 480.5 && item.font >= 10), JSON.stringify(found)); ok('只有加 keeper 的圖有綠線', !found[0]?.green && found[1]?.green === 'rgb(28, 122, 92)' && found[1].inside, JSON.stringify(found));
  const linked = await page.locator('figure.figure-full-column[data-elab] figcaption a[href$=".svg"]').evaluateAll(list => list.map(node => node.href)); ok('兩個原尺寸連結', new Set(linked).size === 2, linked.join());
  for (const [index, url] of linked.entries()) { await page.goto(url); const shape = await page.evaluate(`(${looks.toString()})(document.documentElement)`); ok('圖檔 ' + url.split('/').pop(), shape.tag === 'svg' && Math.abs(shape.width - shape.page) < 1 && Boolean(shape.green) === (index === 1), JSON.stringify(shape)); }
  ok('沒有 JS 錯誤或 404', !page.errors.length, page.errors.join('；')); await page.context().close(); console.log(`電荷分享接線 ${width}px：${lost.length ? '有失敗' : '通過'}`);
}
// 直流掃描：橫軸是輸入電壓。拉寬度、讀某一點、播放、改接線都要照常，畫面上不能再出現時間或延遲。
async function dcSweep(width) {
  const lost = [], ok = (name, condition, detail) => { name = `直流掃描 ${width}px ${name}`; check(name, condition, detail); if (!condition) lost.push(name); }, page = await open(width), tab = async name => { if (await page.locator(`[data-view=${name}]`).isVisible()) await page.click(`[data-view=${name}]`); };
  await page.goto(`${lab}?def=pseudo-nmos&view=wave`); await ready(page); await page.click('#pin');
  for (const [value, want] of [[.25, '0.093 V 對照 0.191 A＝1.8 V 時的供電電流 74.83 µA 對照 149.11'], [1, '0.413 V 對照 0.191 A＝1.8 V 時的供電電流 295.75 µA 對照 149.11']]) { await slide(page, 'WP', value); const got = (await text(page, '#measures')).replace(/\s+/g, ' '); ok(`寬度 ${value}`, got.includes(want), got); }
  const words = (await page.locator('#wave svg text').allTextContents()).join('|'); ok('橫軸與圖例', /輸入 A（V）/.test(words) && /1 µm/.test(words) && /0\.5 µm/.test(words) && !/時間/.test(words), words); ok('沒有延遲說明', await page.locator('#delay-hint').isHidden()); ok('滑桿名稱', await page.getAttribute('#cursor', 'aria-label') === '輸入 A 的電壓');
  await page.locator('#cursor').evaluate(node => { node.value = 1000; node.dispatchEvent(new Event('input', {bubbles: true})); }); await tab('sch'); ok('最後一點的電壓和電流', /A 1\.80 V、Y 0\.41 V。電流：MP1 296 µA、MN1 296 µA/.test(await text(page, '#live')) && await text(page, '#clock') === 'A 1.800 V', await text(page, '#live') + await text(page, '#clock'));
  await page.click('#play'); await page.waitForTimeout(900); await page.click('#play'); const gone = await page.locator('#cursor').evaluate(node => Number(node.value)); ok('播放會往前走', gone > 0 && gone < 1000, gone);
  await page.click('#editor summary'); const source = page.locator('#parts [data-source]').last(); ok('掃描的輸入不能改訊號或刪除', /由直流掃描決定，從 0 V 調到 1\.8 V/.test(await source.innerText()) && await source.locator('button').count() === 0 && await source.locator('select').count() === 1, await source.innerText());
  await page.locator('#parts fieldset').first().locator('[data-pin-select=g]').selectOption('A'); await page.waitForTimeout(50); await ready(page); await tab('wave'); const fixed = (await text(page, '#measures')).replace(/\s+/g, ' '); ok('PMOS 閘極改接 A 就變回一般反相器', /時的 Y 0\.000 V A＝1\.8 V 時的供電電流 0\.00 µA/.test(fixed), fixed);
  const extra = await overflow(page); ok('橫溢', extra <= 0, extra); ok('沒有 JS 錯誤或 404', !page.errors.length, page.errors.join('；')); await page.context().close(); console.log(`直流掃描 ${width}px：${lost.length ? '有失敗' : '通過'}`);
}
// 運算還沒回來時：舊波形不能釘選、不能下載、不能當成新條件的讀值。把送進 Worker 的工作扣住，才能穩定停在這個狀態。
const csvOf = async (def, key, values) => { const wave = await waveform(resolve(def, values, key)), names = Object.keys(wave.values); return [(wave.circuit.dc ? 'sweep_A_V,' : 'time_s,') + names.join(','), ...wave.t.map((t, i) => [t, ...names.map(name => wave.values[name][i])].join(','))].join('\n'); };
async function pending(id, width) {
  const lost = [], ok = (name, condition, detail) => { name = `${id} ${width}px ${name}`; check(name, condition, detail); if (!condition) lost.push(name); };
  const def = JSON.parse(readFileSync(path.join(site, 'courses/labs/elab/defs', id + '.json'), 'utf8')), keys = def.cases ? Object.keys(def.cases) : [undefined], page = await open(width);
  await page.addInitScript(() => {
    const Real = window.Worker, make = URL.createObjectURL; window.files = [];
    window.Worker = class extends Real { postMessage(data) { window.held ? window.held.push(() => super.postMessage(data)) : super.postMessage(data); } };
    URL.createObjectURL = blob => { window.files.push(blob); return make.call(URL, blob); };
  });
  const hold = () => page.evaluate(() => { window.held = []; }), release = async () => { await page.evaluate(() => { const list = window.held; window.held = null; list.forEach(send => send()); }); await ready(page); };
  // 真的按一次（停用的按鈕不會動作），再直接呼叫處理函式，兩種都不能留下舊結果。
  const attempt = () => page.evaluate(() => {
    const at = name => document.getElementById(name), before = window.files.length, disabled = ['pin', 'csv', 'play', 'cursor'].filter(name => at(name).disabled);
    for (const name of ['pin', 'csv']) { at(name).click(); at(name).onclick(); }
    return {disabled: disabled.join(), files: window.files.length - before, pinned: !at('unpin').hidden, shown: [...document.querySelectorAll('#measures dd')].some(node => getComputedStyle(node).visibility !== 'hidden'), busy: at('wave').getAttribute('aria-busy'), deck: at('deck').textContent, status: at('status').dataset.state};
  });
  const blocked = (name, got) => ok(name + '：舊結果不能用', got.disabled === 'pin,csv,play,cursor' && !got.files && !got.pinned && !got.shown && got.busy === 'true' && !got.deck && got.status === 'busy', JSON.stringify(got));
  const fresh = async (name, key, values = {}) => {
    const state = await page.evaluate(async () => { const at = name => document.getElementById(name); at('csv').click(); return {csv: await window.files.at(-1).text(), busy: at('wave').hasAttribute('aria-busy') || at('measures').hasAttribute('aria-busy'), off: ['pin', 'csv', 'play', 'cursor'].filter(name => at(name).disabled).join()}; });
    ok(name + '：CSV 是目前條件的波形', state.csv === await csvOf(def, key, values) && !state.busy && !state.off, state.csv.slice(0, 80) + state.off);
  };
  const choose = key => page.selectOption('#case', key);
  await page.goto(`${lab}?def=${id}&view=wave`); await ready(page); await fresh('一開始', keys[0]);
  for (const key of keys.slice(1)) { await hold(); await choose(key); blocked(`換到 ${key}`, await attempt()); await release(); await fresh(`換到 ${key}`, key); }
  if (keys.length > 1) {
    const last = keys.at(-1), name = key => def.cases[key].label;
    // 連續切換，最後停在 last：中間那次的結果不能冒出來。
    await hold(); await choose(keys[0]); await choose(last); await choose(keys[0]); await choose(last); blocked('連續切換', await attempt()); await release(); await fresh('連續切換', last);
    // 算完再釘選，換條件時對照保留，圖例寫的是當初釘的那一個。
    await page.click('#pin'); await hold(); await choose(keys[0]);
    const mid = await page.evaluate(() => { document.getElementById('pin').onclick(); document.querySelector('#windows button:last-child')?.click(); return document.querySelector('#wave').getAttribute('aria-busy'); }); ok('等待時按別的鈕，畫面仍標為過期', mid === 'true', mid);
    await release(); const labels = (await page.locator('#wave svg text').allTextContents()).join('|'); ok('釘選的是算完的條件', labels.includes(name(last)) && labels.includes(name(keys[0])), labels); await fresh('釘選後', keys[0]);
    await hold(); await choose(last); await page.evaluate(() => document.getElementById('unpin').onclick()); await release(); ok('等待時可以清除對照', await page.locator('#unpin').isHidden()); await choose(keys[0]); await ready(page);
  }
  const param = Object.keys(def.params ?? {}).find(name => JSON.stringify(flatten(def, keys[0]).params).includes(`"${name}"`));
  if (param) {
    const {min, max, step} = def.params[param], next = step ? max : (min + max) / 2; await hold();
    await page.locator('#p-' + param).evaluate((node, value) => { node.value = value; node.dispatchEvent(new Event('input', {bubbles: true})); }, next);
    blocked('拖滑桿後馬上', await attempt()); await page.waitForTimeout(200); blocked('拖滑桿後等待中', await attempt()); await release(); await page.waitForTimeout(50); await ready(page);
    await fresh('拖滑桿', keys[0], {[param]: Number(await page.locator('#p-' + param).inputValue())});
  }
  ok('沒有 JS 錯誤', !page.errors.length, page.errors.join('；')); await page.context().close();
  // 從別的條件開網址，還沒算完前不能看到頁面內建的反相器波形。
  const cold = await open(width); await cold.route('**/*.wasm.gz', route => route.abort()); await cold.goto(`${lab}?def=${id}${keys.length > 1 ? '&case=' + keys.at(-1) : ''}&view=wave`); await ready(cold);
  const built = await cold.locator('#wave svg').count(), message = await text(cold, '#status'); ok('引擎沒下載時不拿反相器的圖頂替', id === 'inv-load' ? built === 1 && /預先算好/.test(message) : built === 0 && !/預先算好/.test(message), built + message); await cold.context().close();
  console.log(`運算等待中 ${id} ${width}px：${lost.length ? '有失敗' : '通過'}`);
}
const waiting = readdirSync(path.join(site, 'courses/labs/elab/defs')).map(file => file.slice(0, -5)).flatMap(id => [1280, 390, 320].map(width => pending(id, width)));
const jobs = [...waiting, walk(1280), walk(390), walk(320), fallbacks(), engines(), spacing()];
jobs.push(...[1280, 390].map(feedback), ...[1280, 390, 320].map(switchState), ...[1280, 390, 320].map(dcSweep), ...[1280, 390, 320].map(wiring), ...[1280, 390, 320].map(footed), ...[1280, 390, 320].map(spare), ...[1280, 390, 320].map(existing), retreats(), oldPages(), ...lessons.flatMap(item => [1280, 390, 320].map(width => lesson(item, width))));
const settle = async list => { for (const outcome of await Promise.allSettled(list)) if (outcome.status === 'rejected') check('流程中斷', false, outcome.reason.message.split('\n')[0]); };
await settle(jobs);
await settle([1280, 390, 320].map(live)); // 要量流暢度，等其他頁面都關了再跑
await browser.close(); server.close();
console.log(`${passed} 項通過、${failed} 項失敗`);
process.exit(failed ? 1 : 0);
