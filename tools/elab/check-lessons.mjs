// 遷移核對：node tools/elab/check-lessons.mjs [--list]
// 每份定義的每個條件，都和舊實驗頁的網表各跑一次。時間點和每條線的電壓要逐位元相同，讀值也要和舊頁的算法相同。
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {muxDeck} from '../../site/courses/labs/cmos/device-tests/mux.mjs';
import {simulate} from '../../site/courses/labs/cmos/spice-session.mjs';
import {deck as splitDeck} from '../../site/courses/labs/cmos/enhanced-keeper/model.mjs';
import {deck as sizingDeck} from '../../site/courses/labs/cmos/footed-gate-sizing/model.mjs';
import {cases as sides, deck as footedDeck} from '../../site/courses/labs/cmos/footed-unfooted/model.mjs';
import {caseKeys, resolve} from '../../site/courses/labs/elab/definition.mjs';
import {measure, waveform} from '../../site/courses/labs/elab/simulate.mjs';

console.error = console.info = () => {};
const labs = fileURLToPath(new URL('../../site/courses/labs/', import.meta.url)), read = file => readFileSync(labs + file, 'utf8');
const a4 = JSON.parse(read('cmos/a4/decks.json')), a5 = JSON.parse(read('cmos/a5/decks.json')), c = JSON.parse(read('cmos/c/decks.json')), held = JSON.parse(read('cmos/latch/decks.json')).hold, deck = item => item.deck ?? item;
// 舊頁 nand-input-order/run.mjs 也是這樣加上 X 的電容。
const nand = (drive, cap) => read(`cmos/nand-input-order/drive-${drive}.cir`).replace(/^\.save .+$/m, line => line + ' v(Nint1)').replace(/^Cload Y 0 20f$/m, line => cap ? line + `\nCinternal Nint1 0 ${20 / 3}f` : line);
// 舊頁的算法：在 [from, to) 內找第一次交越；取樣和交越都用直線內插。
const cross = (old, net, level, up, from = 0, to = Infinity) => { const t = old.get('time'), v = old.get(`v(${net})`); for (let i = 1; i < t.length; i++) if (up ? v[i - 1] < level && v[i] >= level : v[i - 1] > level && v[i] <= level) { const at = t[i - 1] + (t[i] - t[i - 1]) * (level - v[i - 1]) / (v[i] - v[i - 1]); if (at >= from && at < to) return at; } };
const sample = (old, name, time) => { const t = old.get('time'), v = old.get(name), i = t.findIndex(item => item >= time); return v[i - 1] + (v[i] - v[i - 1]) * (time - t[i - 1]) / (t[i] - t[i - 1]); };
const volt = (net, ns) => old => sample(old, `v(${net})`, ns * 1e-9);
const delay = (from, to, up) => old => { const start = cross(old, from, .9, true, 1e-9), stop = cross(old, to, .9, up, 1e-9); return stop === undefined ? undefined : (stop - start) * 1e12; };
const lowest = old => Math.min(...old.get('v(d)').filter((_, i) => old.get('time')[i] >= 1.9e-9 && old.get('time')[i] <= 4.9e-9));
const level = {x: volt('x', 2.5), y: volt('y', 2.5), d: volt('d', 2.5), iD: old => -sample(old, 'i(vd)', 2.5e-9) * 1e6, iL: old => -sample(old, 'i(vh)', 2.5e-9) * 1e6,
  yUp: old => cross(old, 'y', 1.62, true, .96e-9, 2.96e-9) * 1e9 || undefined, yDown: old => cross(old, 'y', .18, false, 2.96e-9) * 1e9 || undefined};
const share = {dMin: lowest, d48: volt('d', 4.8), o48: volt('o', 4.8), tD: delay('a', 'd', false), tO: delay('a', 'o', true)};
const cascade = {early: volt('d2', 1.8), end: volt('d2', 4.8)}, and = {w4: volt('w', 4.8), x4: volt('x', 4.8), y4: volt('y', 4.8), z4: volt('z', 4.8), zUp: old => cross(old, 'z', .9, true) * 1e9 || undefined};
const order = net => ({tPHL: delay(net, 'y', false), x0: volt('nint1', .99)});
const couple = {tp: delay('a', 'y', true), yLow: old => Math.min(...old.get('v(y)').filter((_, i) => old.get('time')[i] >= .9e-9 && old.get('time')[i] <= 1.6e-9))}, sizes = {tp: delay('a', 'y', false)};
// 舊頁只有沒漏電的網表；漏電條件是在同一份網表的 X 對地加一顆 200 kΩ。
const leaky = held.replace(/^Cq q 0 10f$/m, line => line + '\nRleak x 0 200k'), edge = (net, up) => old => cross(old, net, .9, up) * 1e9;
const latch = {dRise: edge('d', true), enFall: edge('m', false), dFall: edge('d', false), q1: volt('q', 1), d28: volt('d', 2.8), x28: volt('xm.x', 2.8), q28: volt('q', 2.8)};
const through = {n3: volt('yn', 3), t3: volt('yt', 3), n6: volt('yn', 6), t6: volt('yt', 6)}, mux = {y2: volt('y', 2), y5: volt('y', 5)};
// CMOS Lab 的網表由頁面程式即時產生，這裡直接呼叫同一段程式：20 fF、80 ps、PMOS 2 µm、A 送脈波，和頁面預設相同。另外存下 B、C 和內部節點。
const require = createRequire(import.meta.url), {presets, inputs, circuit} = require(labs + 'cmos/builder.js'), {circuitNetlist} = require(labs + 'cmos/lab.js');
const gate = (name, bits, renamed = {pint1: 'PX', nint1: 'NX'}) => {
  const tree = presets[name](), names = inputs(tree), p = circuit(tree, 'p').devices, n = circuit(tree, 'n').devices, nodes = [...new Set([...p, ...n].flatMap(item => [item.a, item.b]))].filter(net => /int/.test(net));
  const text = circuitNetlist({names, bits: Object.fromEntries(names.map((net, i) => [net, Number(bits[i])])), p, n}, {c: 20, slew: 80, width: 2, drive: 'A'}).replace(/^\.save .+$/m, line => line + [...names.slice(1), ...nodes].map(net => ` v(${net})`).join(''));
  return [text, {yHigh: volt('y', 3), yLow: volt('y', 6.5)}, renamed];
};
// 直流掃描：舊頁讀最後一點（輸入 1.8 V）的輸出和電源電流。
const final = {vol: old => old.get('v(y)').at(-1), idd: old => -old.get('i(vdd)').at(-1) * 1e6};
// 弱上拉：舊網表從 Out、X 都是 0 V 開始（.ic 和 uic），平台從穩定狀態開始，所以這裡拿掉那兩處再比。原本的寫法在 1 ns 預充完成後讀值也要相同，另外核對。
const weak = read('cmos/weak-pullup-sharing/weak-pullup.cir').replace(/^\.save .+$/m, line => line + ' v(tail)'), settled = weak.replace(/^\.ic .+\n/m, '').replace(/ uic$/m, '');
const pull = {y69: volt('y', 6.9), y74: volt('y', 7.4), x74: volt('x', 7.4), y88: volt('y', 8.8), y95: volt('y', 9.5)};
// 三種有底部開關的動態閘：舊頁用加法算時間，會印出 3.1999999999999997n 這種數字，先改回 3.2n；反相器沒有用到 B，拿掉那個沒接元件的電源。平台把 NAND、NOR 多出來的 B 寫在最後，所以舊網表的那兩行也移到同樣的位置；接線和數值都不動。
const sizing = id => { const text = sizingDeck(id).replace(/\d+\.\d{7,}n/g, item => Number(parseFloat(item).toFixed(6)) + 'n').replace(/^\.save .+$/m, line => line + ' v(tail)' + (id === 'nand' ? ' v(mid)' : '')); if (id === 'inv') return text.replace(/^VB .+\n/m, '').replace(' v(b)', ''); const move = (text, line, after) => { const [found] = line.exec(text); return text.replace(found, '').replace(after, item => item + found); }; return move(move(text, /^VB .+\n/m, /^VP .+\n/m), /^MB .+\n/m, /^CY .+\n/m); };
const before = {p0: volt('y', .8), p2: volt('y', 6.8), p3: volt('y', 9.8)}, four = {...before, e00: volt('y', 2.5), e01: volt('y', 5.5), e10: volt('y', 8.5), e11: volt('y', 11.5)}, toGate = {phi: 'CLK', tail: 'F', mid: 'M'};
const keepers = Object.fromEntries(['xa', 'ya', 'xb', 'yb'].flatMap(net => [1.8, 4.5, 5.8].map((ns, i) => [net + (i + 1), volt(net, ns)])));
// 定義 → 條件 → [舊網表, 讀值算法, 舊網路名 → 新網路名]；同一個電路只改參數時，條件寫成「?參數=值」
const lessons = {
  'nand-order': {'a-last': [nand('A'), order('a'), {nint1: 'X'}], 'b-last': [nand('B'), order('b'), {nint1: 'X'}], 'a-last-cx': [nand('A', true), order('a'), {nint1: 'X'}], 'b-last-cx': [nand('B', true), order('b'), {nint1: 'X'}]},
  'level-shifter': {v100: [deck(c['level-nominal']), level], v055: [deck(c['level-weak']), level]},
  'charge-sharing': {hold: [deck(a5['share-floating']), share], 'hold-keeper': [deck(a5['share-keeper']), share], pull: [deck(a5['share-floating-discharge']), share], 'pull-keeper': [deck(a5['share-keeper-discharge']), share]},
  'domino-cascade': {direct: [deck(a5['domino-bare']), cascade], buffered: [deck(a5['domino-buffered']), cascade], idle: [deck(a5['domino-buffered-idle']), cascade]},
  'domino-fig927': {'': [deck(a5['domino-fig927-fixed']), {x1: volt('d1', 1.055), y1: volt('d2', 1.055), y4: volt('d2', 4.8), x5: volt('d1', 5.8), y5: volt('d2', 5.8)}, {d1: 'X', d2: 'Y'}]},
  'domino-fig928': {'abc-high': [deck(a5['domino-fig928-abc-high']), and], 'c-low': [deck(a5['domino-fig928-c-low']), and]},
  'line-coupling': Object.fromEntries(['same', 'quiet', 'opposite'].map(key => [key, [deck(a4['coupling-' + key]), couple]])),
  'branch-sizing': {unit: [deck(a4['sizing-unit']), sizes], equal: [deck(a4['sizing-equal-effort']), sizes]},
  'pass-gate': {'': [read('cmos/device-tests/pass-gate.cir'), through]},
  'tg-latch': Object.fromEntries([['hold', held], ['leak', leaky]].map(([key, text]) => [key, [text.replace(/^\.save .+$/m, line => line + ' v(xm.x) v(xm.xb) v(xm.loop)'), latch, {m: 'EN', 'xm.x': 'X', 'xm.xb': 'XB', 'xm.loop': 'FB'}]])),
  nor2: {b0: gate('nor', '00'), b1: gate('nor', '01')},
  aoi21: {c0: gate('aoi', '110'), c1: gate('aoi', '111')},
  oai21: {c0: gate('oai', '110'), c1: gate('oai', '101')},
  aoi22: {split: gate('aoi22', '1010', {pint1: 'PX', nint1: 'N1', nint2: 'N2'}), pair: gate('aoi22', '1100', {pint1: 'PX', nint1: 'N1', nint2: 'N2'})},
  oai31: {d0: gate('oai31', '1110', {pint1: 'P1', pint2: 'P2', nint1: 'NX'}), d1: gate('oai31', '1001', {pint1: 'P1', pint2: 'P2', nint1: 'NX'})},
  'pseudo-nmos': Object.fromEntries([['weak', .25], ['medium', .5], ['strong', 1]].map(([key, width]) => ['?WP=' + width, [deck(a5['pseudo-' + key]), final]])),
  // 舊頁兩側各用一個電源量電流，平台共用一個電源、讀 PMOS 的電流；另外存下中間節點。
  footed: {'': [footedDeck().replace(/^\.save .+$/m, line => `${line} v(${sides[0].tail})`), {y1: volt('yf', 2), y2: volt('yu', 2), i1: old => -sample(old, 'i(vf)', 2e-9) * 1e6, i2: old => -sample(old, 'i(vu)', 2e-9) * 1e6, e1: volt('yf', 6), e2: volt('yu', 6), r2: volt('yu', 3.4)}, {yf: 'Y1', yu: 'Y2', nf: 'F'}]},
  'weak-pullup': {'': [settled, pull, {phi: 'CLK', y: 'Out', tail: 'F'}]},
  'footed-sizing': {inv: [sizing('inv'), {...before, e0: volt('y', 2.5), e1: volt('y', 8.5)}, toGate], nand: [sizing('nand'), four, toGate], nor: [sizing('nor'), four, toGate]},
  'split-keeper': {'': [splitDeck(), keepers, {phi: 'CLK'}]},
  'tg-mux2': {d01: [muxDeck('01'), mux], d10: [muxDeck('10'), mux]},
};
const problems = [];
let cases = 0, numbers = 0, readings = 0;
for (const [id, table] of Object.entries(lessons)) {
  const def = JSON.parse(read(`elab/defs/${id}.json`));
  if (String(caseKeys(def)) !== String(Object.keys(table).filter(key => key && !key.startsWith('?')))) problems.push(`${id}：有條件沒有對應的舊網表`);
  for (const [key, [text, old, names = {}]] of Object.entries(table)) {
    const only = key.startsWith('?'), values = Object.fromEntries([...new URLSearchParams(only ? key : '')].map(([name, value]) => [name, Number(value)]));
    const wave = await waveform(resolve(def, values, only ? undefined : key || undefined)), columns = new Map((await simulate(text)).result.data.map(item => [item.name.toLowerCase(), item.values]));
    const where = `${id}${key && ' · ' + key}`;
    let traces = 0;
    const compare = (name, before, after) => { traces++; numbers += before.length; if (!after || before.length !== after.length || before.some((value, i) => value !== after[i])) problems.push(`${where}：${name} 和舊網表不同`); };
    compare('橫軸', columns.get(wave.circuit.dc ? 'v(v-sweep)' : 'time') ?? columns.get('v-sweep'), wave.t);
    for (const [name, values] of columns) {
      const net = /^v\((.+)\)$/.exec(name)?.[1];
      if (net && net !== 'v-sweep') compare(name, values, wave.values[Object.keys(wave.values).find(item => item.toLowerCase() === `v(${names[net] ?? net})`.toLowerCase())]);
    }
    cases++;
    const shown = [];
    for (const name of Object.keys(wave.circuit.measures)) {
      const want = old[name]?.(columns), got = measure(wave, name), spec = wave.circuit.measures[name];
      readings++;
      const text = want === undefined ? '沒有跨越' : want.toFixed(spec.digits).replace(/^-(?=0(\.0*)?$)/, '');
      if (!old[name] || (want === undefined ? !got.none : got.text !== text)) problems.push(`${where}：${name} 舊頁 ${text}，平台 ${got.text ?? got.error}`);
      shown.push(`${spec.label} ${text}${want === undefined ? '' : ' ' + spec.unit}`);
    }
    if (process.argv.includes('--list')) console.log(`${where}：${wave.t.length} 點 × ${traces} 欄；${shown.join('、')}`);
  }
}
// 弱上拉照舊網表原本的起點再讀一次。
{ const columns = new Map((await simulate(weak)).result.data.map(item => [item.name.toLowerCase(), item.values])), wave = await waveform(resolve(JSON.parse(read('elab/defs/weak-pullup.json')))); for (const [name, work] of Object.entries(pull)) { readings++; const want = work(columns).toFixed(3), got = measure(wave, name).text; if (want !== got) problems.push(`weak-pullup 原起點：${name} 舊頁 ${want}，平台 ${got}`); } }
console.log(`${Object.keys(lessons).length} 份定義、${cases} 組條件，比對 ${numbers} 個模擬值、${readings} 個讀值`);
if (problems.length) { console.log('未通過：\n  ' + problems.join('\n  ')); process.exit(1); }
console.log('和舊實驗頁逐位元相同，讀值一致');
process.exit(0);
