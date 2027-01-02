// 文章產圖：node tools/elab/build-figures.mjs [--check]
// 掃描 site/ 內所有 HTML，把電路定義的圖和數字填進去。--check 只比對，內容過期就失敗。
//   <figure data-elab="定義#圖名">…作者寫的圖說…</figure>   圖放在 elab 註解標記之間
//   <span data-elab-value="定義.量測名?CL=80"></span>        加 data-elab-unit 會連單位一起寫；條件寫 ?case=名稱；兩個量測中間放「 - 」會寫差值
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compareBindings, expected, leftovers, platformFigures, waiting} from './bindings.mjs';
import {caseKeys, flatten, resolve} from '../../site/courses/labs/elab/definition.mjs';
import {layoutSvg} from '../../site/courses/labs/elab/layout.mjs';
import {schematicSvg} from '../../site/courses/labs/elab/schematic.mjs';
import {measure, runTests, waveform} from '../../site/courses/labs/elab/simulate.mjs';
import {waveSvg} from '../../site/courses/labs/elab/wave.mjs';

console.error = console.info = () => {}; // 引擎提示不印
// 課文裡的版面：波形圖桌面寬 480 px，座標寬 360，所以刻度字剛好 16 px；手機放不下時跟著縮。電路圖一列最寬 360，多級會往下排；要左右對照的圖（heads）固定排成一列。
const WAVE = 480, ROW = 360;
const site = fileURLToPath(new URL('../../site/', import.meta.url)), folder = path.join(site, 'courses/labs/elab/defs');
const check = process.argv.includes('--check'), defs = new Map(), waves = new Map();
for (const file of readdirSync(folder)) {
  const def = JSON.parse(readFileSync(path.join(folder, file), 'utf8'));
  resolve(def);
  if (def.id + '.json' !== file) throw Error(`${file} 的 id 應該和檔名相同`);
  // 有的線只在某幾個條件裡有，例如反相器沒有 B；平台頁會略過，但至少要有一個條件用到。
  { const nets = new Set((def.cases ? caseKeys(def) : [undefined]).flatMap(key => resolve(def, {}, key).nets)), lost = (def.watch ?? []).filter(net => !nets.has(net)); if (lost.length) throw Error(`${file} 的 watch 找不到 ${lost.join('、')}`); }
  defs.set(def.id, def);
}
const get = id => defs.get(id) ?? (() => { throw Error(`沒有電路定義 ${id}`); })();
const solve = (id, values = {}, name) => {
  const key = id + '#' + (name ?? caseKeys(get(id))[0] ?? '') + JSON.stringify(Object.entries(values).sort());
  if (!waves.has(key)) waves.set(key, waveform(resolve(get(id), values, name)));
  return waves.get(key);
};
async function figure(reference, lesson) {
  const [id, name] = reference.split('#'), def = get(id), spec = def.figures?.[name];
  if (!spec) throw Error(`${id} 沒有名為 ${name} 的圖`);
  const circuit = resolve(def, {}, spec.case);
  if (spec.view === 'schematic') return schematicSvg(circuit, {...spec, row: ROW, shown: lesson ? WAVE : 0}).svg;
  if (spec.view === 'layout') {
    const drawn = layoutSvg(circuit, spec);
    if (drawn.reason) throw Error(`${reference}：${drawn.reason}`);
    return drawn.svg;
  }
  // 替代文字裡的 {量測名} 換成這張圖第一個條件的讀值。
  const first = spec.cases?.[0] ?? spec.case, lead = await solve(id, {}, first);
  const alt = spec.alt.replace(/\{(\w+)\}/g, (_, item) => { const got = lead.circuit.measures[item] ? measure(lead, item) : {error: '沒有量測 ' + item}; if (got.error) throw Error(`${reference} 的替代文字：${got.error}`); return got.text; });
  let cases = [{}];
  for (const [param, values] of Object.entries(spec.sweep ?? {})) cases = cases.flatMap(item => values.map(value => ({...item, [param]: value})));
  const shapes = spec.cases ?? [spec.case], names = shapes.flatMap(shape => cases.map(item => [...(spec.cases ? [def.cases[shape].label] : []), ...Object.entries(item).map(([param, value]) => `${value} ${def.params[param].unit.replace('um', 'µm')}`)].join('、')));
  const results = [];
  for (const shape of shapes) for (const item of cases) results.push(await solve(id, item, shape));
  return waveSvg(results, {...spec, alt, names, shown: WAVE}).svg;
}
async function value(reference, unit) {
  const sides = [];
  for (const side of reference.split(' - ')) sides.push(await reading(side));
  if (sides.length === 1) return sides[0].text + (unit ? ' ' + sides[0].unit : '');
  const [a, b] = sides;
  if (sides.length !== 2 || a.unit !== b.unit) throw Error(`${reference}：只能相減兩個單位相同的數值`);
  return (a.value - b.value).toFixed(a.digits) + (unit ? ' ' + a.unit : '');
}
async function reading(reference) {
  const [, id, name, query] = /^([a-z0-9-]+)\.([A-Za-z0-9_]+)(?:\?(.+))?$/.exec(reference) ?? (() => { throw Error(`數值引用寫法不對：${reference}`); })();
  const {case: shape, ...rest} = Object.fromEntries(new URLSearchParams(query)), wave = await solve(id, Object.fromEntries(Object.entries(rest).map(([key, item]) => [key, Number(item)])), shape);
  if (!Object.hasOwn(wave.circuit.measures ?? {}, name)) throw Error(`${id} 沒有量測 ${name}`);
  const got = measure(wave, name);
  if (got.error) throw Error(`${reference}：${got.error}`);
  return {...got, digits: wave.circuit.measures[name].digits ?? 1};
}
async function replaceAll(text, pattern, work) {
  let output = '', last = 0;
  for (const match of text.matchAll(pattern)) { output += text.slice(last, match.index) + await work(match); last = match.index + match[0].length; }
  return output + text.slice(last);
}
// 圖可以另存成獨立圖檔，放在課文的 measurements 資料夾；內容和課文裡的圖來自同一份定義。不寫固定寬高，直接打開時才會配合視窗大小。
async function file(id, name) {
  const svg = (await figure(`${id}#${name}`, false)).replace(/^<svg (viewBox="[^"]+") width="[^"]+" height="[^"]+"(.*?) style="[^"]*">/, '<svg xmlns="http://www.w3.org/2000/svg" $1$2>') + '\n', target = path.posix.join('digital-integrated-circuits/measurements', get(id).figures[name].file), full = path.join(site, target);
  if (files.has(target)) throw Error(`${target} 有兩張圖要寫入`);
  files.add(target);
  if (existsSync(full) && readFileSync(full, 'utf8') === svg) return;
  stale.push(target); if (!check) writeFileSync(full, svg);
}
const problems = [], stale = [], files = new Set(), bound = new Map(), open = [];
let figures = 0, values = 0, pages = 0;
for (const file of readdirSync(site, {recursive: true}).filter(name => name.endsWith('.html')).sort()) {
  const before = readFileSync(path.join(site, file), 'utf8');
  open.push(...waiting(before).map(name => `${file}：${name}`));
  if (!/data-elab/i.test(before)) continue;
  pages++; bound.set(file, before);
  try {
    let after = await replaceAll(before, /(<figure\b[^>]*\bdata-elab="([^"]+)"[^>]*>)(.*?)(<\/figure>)/gs, async ([, open, reference, inner, close]) => {
      figures++;
      return `${open}<!-- elab:start -->${await figure(reference, file.startsWith('digital-integrated-circuits'))}<!-- elab:end -->${inner.replace(/<!-- elab:start -->.*?<!-- elab:end -->/s, '')}${close}`;
    });
    after = await replaceAll(after, /(<span\b[^>]*\bdata-elab-value="([^"]+)"[^>]*>)[^<]*(<\/span>)/g, async ([whole, open, reference, close]) => {
      values++;
      return open + await value(reference.replaceAll('&amp;', '&'), /\bdata-elab-unit\b/.test(open)) + close;
    });
    if (platformFigures(after).length !== (after.match(/elab:start/g)?.length ?? 0)) throw Error('有平台圖沒有填進去：要寫成小寫的 <figure data-elab="定義#圖名">，屬性值用雙引號');
    bound.set(file, after); problems.push(...leftovers(after).map(text => `${file}：${text}`));
    if (after !== before) { stale.push(file); if (!check) writeFileSync(path.join(site, file), after); }
  } catch (error) { problems.push(`${file}：${error.message}`); }
}
for (const [id, def] of defs) for (const [name, spec] of Object.entries(def.figures ?? {})) if (spec.file) await file(id, name).catch(error => problems.push(`${id}#${name} 的圖檔：${error.message}`));
// 每頁的圖、數字和連結要和 bindings.json 一模一樣，少一個或多一個都不行；有 lesson 的定義，那篇課文一定要在清單裡。
for (const page of new Set([...Object.keys(expected), ...bound.keys()])) problems.push(...(bound.has(page) || existsSync(path.join(site, page)) ? compareBindings(page, bound.get(page) ?? readFileSync(path.join(site, page), 'utf8')) : [`${page} 不存在，但 bindings.json 有這一頁`]));
for (const [id, {lesson}] of defs) {
  if (!lesson) continue;
  const [folder, anchor] = lesson.page.split('#'), name = path.posix.join('digital-integrated-circuits', folder, 'index.html'), file = path.join(site, name);
  const page = existsSync(file) ? readFileSync(file, 'utf8') : '', listed = expected[name];
  if (anchor ? !page.includes(`id="${anchor}"`) : !page) problems.push(`${id} 的返回連結 ${lesson.page} 不存在`);
  if (!listed?.links.some(link => new URLSearchParams(link).get('def') === id)) problems.push(`bindings.json 沒有 ${name} 連到 ${id} 的平台連結`);
}
let tests = 0;
for (const [id, def] of defs) for (const key of def.cases ? caseKeys(def) : [undefined]) for (const item of await runTests(flatten(def, key).tests ?? [], at => resolve(def, at, key))) {
  tests++;
  if (!item.pass) problems.push(`${id}${key ? ' · ' + key : ''} 的測項「${item.name}」未通過：${item.detail}`);
}
if (check) for (const file of stale) problems.push(`${file} 的圖或數字和電路定義不一致，請執行 node tools/elab/build-figures.mjs`);
console.log(`${defs.size} 份定義、${tests} 組測項；${pages} 頁引用 ${figures} 張圖、${values} 個數值；另存 ${files.size} 個圖檔${check ? '' : `，更新 ${stale.length} 個檔案：${stale.join('、') || '無'}`}`);
if (problems.length) { console.log('未通過：\n  ' + problems.join('\n  ')); process.exit(1); }
if (open.length) console.log(`還沒對應到電路定義的圖位 ${open.length} 個（只列出，不擋發布）：\n  ` + open.join('\n  '));
console.log('全部一致');
process.exit(0);
