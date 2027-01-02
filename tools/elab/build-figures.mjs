// 文章產圖：node tools/elab/build-figures.mjs [--check]
// 掃描 site/ 內所有 HTML，把電路定義的圖和數字填進去。--check 只比對，內容過期就失敗。
//   <figure data-elab="定義#圖名">…作者寫的圖說…</figure>   圖放在 elab 註解標記之間
//   <span data-elab-value="定義.量測名?CL=80"></span>        加 data-elab-unit 會連單位一起寫
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {resolve} from '../../site/courses/labs/elab/definition.mjs';
import {layoutSvg} from '../../site/courses/labs/elab/layout.mjs';
import {schematicSvg} from '../../site/courses/labs/elab/schematic.mjs';
import {measure, runTests, transient} from '../../site/courses/labs/elab/simulate.mjs';
import {waveSvg} from '../../site/courses/labs/elab/wave.mjs';

console.error = console.info = () => {}; // 引擎提示不印
const site = fileURLToPath(new URL('../../site/', import.meta.url)), folder = path.join(site, 'courses/labs/elab/defs');
const check = process.argv.includes('--check'), defs = new Map(), waves = new Map();
for (const file of readdirSync(folder)) {
  const def = JSON.parse(readFileSync(path.join(folder, file), 'utf8'));
  resolve(def);
  if (def.id + '.json' !== file) throw Error(`${file} 的 id 應該和檔名相同`);
  defs.set(def.id, def);
}
const get = id => defs.get(id) ?? (() => { throw Error(`沒有電路定義 ${id}`); })();
const solve = (id, values = {}) => {
  const key = id + JSON.stringify(Object.entries(values).sort());
  if (!waves.has(key)) waves.set(key, transient(resolve(get(id), values)));
  return waves.get(key);
};
async function figure(reference) {
  const [id, name] = reference.split('#'), def = get(id), spec = def.figures?.[name];
  if (!spec) throw Error(`${id} 沒有名為 ${name} 的圖`);
  const circuit = resolve(def);
  if (spec.view === 'schematic') return schematicSvg(circuit, {alt: spec.alt}).svg;
  if (spec.view === 'layout') {
    const drawn = layoutSvg(circuit, spec);
    if (drawn.reason) throw Error(`${reference}：${drawn.reason}`);
    return drawn.svg;
  }
  let cases = [{}];
  for (const [param, values] of Object.entries(spec.sweep ?? {})) cases = cases.flatMap(item => values.map(value => ({...item, [param]: value})));
  const names = cases.map(item => Object.entries(item).map(([param, value]) => `${value} ${def.params[param].unit.replace('um', 'µm')}`).join('、'));
  const results = [];
  for (const item of cases) results.push(await solve(id, item));
  return waveSvg(results, {...spec, names}).svg;
}
async function value(reference, unit) {
  const [, id, name, query] = /^([a-z0-9-]+)\.([A-Za-z0-9_]+)(?:\?(.+))?$/.exec(reference) ?? (() => { throw Error(`數值引用寫法不對：${reference}`); })();
  if (!Object.hasOwn(get(id).measures ?? {}, name)) throw Error(`${id} 沒有量測 ${name}`);
  const got = measure(await solve(id, Object.fromEntries([...new URLSearchParams(query)].map(([key, item]) => [key, Number(item)]))), name);
  if (got.error) throw Error(`${reference}：${got.error}`);
  return got.text + (unit ? ' ' + got.unit : '');
}
async function replaceAll(text, pattern, work) {
  let output = '', last = 0;
  for (const match of text.matchAll(pattern)) { output += text.slice(last, match.index) + await work(match); last = match.index + match[0].length; }
  return output + text.slice(last);
}
const problems = [], stale = [];
let figures = 0, values = 0, pages = 0;
for (const file of readdirSync(site, {recursive: true}).filter(name => name.endsWith('.html')).sort()) {
  const before = readFileSync(path.join(site, file), 'utf8');
  if (!before.includes('data-elab')) continue;
  pages++;
  try {
    let after = await replaceAll(before, /(<figure\b[^>]*\bdata-elab="([^"]+)"[^>]*>)(.*?)(<\/figure>)/gs, async ([, open, reference, inner, close]) => {
      figures++;
      return `${open}<!-- elab:start -->${await figure(reference)}<!-- elab:end -->${inner.replace(/<!-- elab:start -->.*?<!-- elab:end -->/s, '')}${close}`;
    });
    after = await replaceAll(after, /(<span\b[^>]*\bdata-elab-value="([^"]+)"[^>]*>)[^<]*(<\/span>)/g, async ([whole, open, reference, close]) => {
      values++;
      return open + await value(reference.replaceAll('&amp;', '&'), /\bdata-elab-unit\b/.test(open)) + close;
    });
    if ((after.match(/\bdata-elab="/g)?.length ?? 0) !== (after.match(/elab:start/g)?.length ?? 0)) throw Error('有 data-elab 沒有寫在 figure 上');
    if (after !== before) { stale.push(file); if (!check) writeFileSync(path.join(site, file), after); }
  } catch (error) { problems.push(`${file}：${error.message}`); }
}
let tests = 0;
for (const [id, def] of defs) for (const item of await runTests(def.tests ?? [], at => resolve(def, at))) {
  tests++;
  if (!item.pass) problems.push(`${id} 的測項「${item.name}」未通過：${item.detail}`);
}
if (check) for (const file of stale) problems.push(`${file} 的圖或數字和電路定義不一致，請執行 node tools/elab/build-figures.mjs`);
console.log(`${defs.size} 份定義、${tests} 組測項；${pages} 頁引用 ${figures} 張圖、${values} 個數值${check ? '' : `，更新 ${stale.length} 頁：${stale.join('、') || '無'}`}`);
if (problems.length) { console.log('未通過：\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('全部一致');
process.exit(0);
