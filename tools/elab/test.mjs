// 平台核心的單元測試：node tools/elab/test.mjs
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {runDeck, simulate} from '../../site/courses/labs/cmos/spice-session.mjs';
import {bindingsOf, compareBindings, expected, leftovers, waiting} from './bindings.mjs';
import {COLORS, caseKeys, decode, encode, flatten, resolve, toDeck} from '../../site/courses/labs/elab/definition.mjs';
import {amps, currentAlong, currentIn, segments} from '../../site/courses/labs/elab/flow.mjs';
import {reading, targets} from '../../site/courses/labs/elab/live.mjs';
import {checkLayout, layoutSvg, planLayout} from '../../site/courses/labs/elab/layout.mjs';
import {chain, feedbackLoop, fraction, latch, passes, schematicSvg, switches} from '../../site/courses/labs/elab/schematic.mjs';
import {interpolate, measure, runTests, transient, waveform} from '../../site/courses/labs/elab/simulate.mjs';
import {analyse} from '../../site/courses/labs/elab/topology.mjs';
import {thin} from '../../site/courses/labs/elab/svg.mjs';
import {waveSvg} from '../../site/courses/labs/elab/wave.mjs';

console.error = console.info = () => {};
const load = id => JSON.parse(readFileSync(new URL(`../../site/courses/labs/elab/defs/${id}.json`, import.meta.url), 'utf8'));
const inverter = load('inv-load'), order = load('nand-order'), sharing = load('charge-sharing'), shifter = load('level-shifter');
const change = (work, from = inverter) => { const copy = structuredClone(from); work(copy); return copy; };
const gate = (mos, inputs, vectors = []) => ({v: 1, id: 'gate', title: 'gate', use: 'teach-180@1',
  parts: [...mos.map(([id, d, g, s]) => ({id, kind: id[0] === 'P' ? 'pmos' : 'nmos', d, g, s, b: id[0] === 'P' ? 'VDD' : '0', w: id[0] === 'P' ? 2 : 1, l: .18})), {id: 'CL', kind: 'cap', p: 'Y', n: '0', value: 20}],
  stimuli: [{id: 'VDD', p: 'VDD', dc: 1.8, supply: true}, ...inputs.map(net => ({id: 'V' + net, p: net, dc: 1.8}))], runs: {tran: {step: '5p', stop: '2n'}}, tests: [{name: '真值表', why: '測試', vectors}]});
const table = (inputs, logic) => Array.from({length: 2 ** inputs.length}, (_, i) => { const row = Object.fromEntries(inputs.map((net, k) => [net, i >> k & 1])); return {...row, Y: Number(logic(row))}; });
const nand = gate([['P1', 'Y', 'A', 'VDD'], ['P2', 'Y', 'B', 'VDD'], ['N1', 'Y', 'A', 'X'], ['N2', 'X', 'B', '0']], ['A', 'B'], table(['A', 'B'], row => !(row.A && row.B)));
const nor = gate([['P1', 'M', 'A', 'VDD'], ['P2', 'Y', 'B', 'M'], ['N1', 'Y', 'A', '0'], ['N2', 'Y', 'B', '0']], ['A', 'B'], table(['A', 'B'], row => !(row.A || row.B)));
const aoi = gate([['P1', 'M', 'A', 'VDD'], ['P2', 'M', 'B', 'VDD'], ['P3', 'Y', 'C', 'M'], ['P4', 'Y', 'D', 'M'], ['N1', 'Y', 'A', 'X1'], ['N2', 'X1', 'B', '0'], ['N3', 'Y', 'C', 'X2'], ['N4', 'X2', 'D', '0']], ['A', 'B', 'C', 'D'], table(['A', 'B', 'C', 'D'], row => !(row.A && row.B || row.C && row.D)));
// 每個原始點到折線的最短距離，取最大值。另外寫一份，不借用減點自己的算法。
const astray = (points, kept) => Math.max(...points.map(([x, y]) => Math.min(...kept.slice(1).map(([c, d], i) => { const [a, b] = kept[i], u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return Math.hypot(x - a - t * u, y - b - t * v); }))));
const drawn = (svg, trace) => [...svg.matchAll(/<path d="M([^"]+)"[^>]*data-trace="([^"]+)"/g)].filter(match => match[2] === trace).map(match => match[1].split('L').map(point => point.split(' ').map(Number)));
const ticks = svg => Object.fromEntries([...svg.matchAll(/<text x="34" y="([\d.]+)"[^>]*text-anchor="end"[^>]*>([^<]+)</g)].map(match => [match[2], Number(match[1]) - 4]));
// 電阻串到 Y，鄰線經電容耦合：鄰線往下時 Y 會低於 0 V，往上時會高過電源。
const coupled = (from, to) => ({v: 1, id: 'coupled', title: 'coupled', use: 'teach-180@1', parts: [{id: 'R1', kind: 'res', p: 'A', n: 'Y', value: 2000}, {id: 'C1', kind: 'cap', p: 'Y', n: '0', value: 20}, {id: 'C2', kind: 'cap', p: 'Y', n: 'N', value: 10}],
  stimuli: [{id: 'VA', p: 'A', dc: to ? 1.8 : 0}, {id: 'VN', p: 'N', pwl: [['0', from], ['1n', from], ['1.002n', to]]}], runs: {tran: {step: '0.5p', stop: '1.6n'}}});
const checks = {
  '平台波形和舊頁網表逐位元相同（20 與 80 fF）': async () => {
    for (const CL of [20, 80]) {
      const old = await runDeck(`CMOS inverter teaching model\nVdd VDD 0 1.8\nVin A 0 PULSE(0 1.8 1n 80p 80p 3n 7n)\nMP1 Y A VDD VDD PDEV L=0.18u W=2u\nMN1 Y A 0 0 NDEV L=0.18u W=1u\nCload Y 0 ${CL}f\n.model PDEV PMOS (LEVEL=1 VTO=-0.45 KP=55u LAMBDA=0.04)\n.model NDEV NMOS (LEVEL=1 VTO=0.45 KP=110u LAMBDA=0.04)\n.temp 25\n.tran 5p 7n 0 5p\n.save v(a) v(y)\n.end`);
      const now = await transient(resolve(inverter, {CL})), column = name => old.data.find(item => item.name === name).values;
      assert.deepEqual(now.t, column('time')); assert.deepEqual(now.values['v(Y)'], column('v(y)')); assert.deepEqual(now.values['v(A)'], column('v(a)'));
    }
  },
  '網址編碼可還原，且在 2,000 字內': async () => {
    for (const def of [inverter, nand, aoi]) { const code = await encode(def); assert.deepEqual(await decode(code), def); assert.ok(code.length < 2000, code.length); }
  },
  '擋下壞網址和過大的解壓內容': async () => {
    await assert.rejects(decode('2.abc')); await assert.rejects(decode('1.abcd')); await assert.rejects(decode('1.' + 'A'.repeat(9000)));
    await assert.rejects(encode({junk: 'x'.repeat(3e6)}).then(decode), /太大/);
  },
  '拒絕不合格式的定義': () => {
    const bad = [
      [def => { def.parts[0].d = 'Y\n.include /x'; }, /網路名/], [def => { def.parts[0].d = 'gnd'; }, /接地請寫 0/], [def => { def.parts[0].d = 'y'; }, /大小寫/],
      [def => { def.parts[0].w = '1u W=9'; }, /數字/], [def => { def.parts[0].w = '{NOPE}'; }, /沒有宣告/], [def => { def.parts[0].w = '{CL}'; }, /單位不對/], [def => { def.parts[0].w = -1; }, /範圍/],
      [def => { def.parts[1].id = 'mp1'; }, /重複/], [def => { def.parts[0].kind = 'subckt'; }, /不支援/], [def => { def.parts[0].extra = 1; }, /不認得/], [def => { def.parts[0].kind = '__proto__'; }, /不支援/],
      [def => { def.use = 'sky130'; }, /電晶體參數/], [def => { def.runs.tran.stop = '1m'; }, /最多/], [def => { def.stimuli[1].pulse.rise = '80p)'; }, /時間/], [def => { def.stimuli[1].p = 'VDD'; }, /兩個訊號源/],
      [def => { def.measures.tpHL.to = 'v(Q) fall 0.9'; }, /找不到網路/], [def => { def.tests[1].expect = {nope: [1, 2]}; }, /找不到量測/], [def => { delete def.tests[0].why; }, /缺少 why/], [def => { def.figures.fall.window = ['2n', '1n']; }, /範圍不對/],
      [def => { def.parts = Array(129).fill(def.parts[0]); }, /最多 128/], [def => { def.stimuli[0].dc = 1.2; }, /supply/],
    ];
    for (const [work, message] of bad) assert.throws(() => resolve(change(work)), message);
    assert.throws(() => resolve(inverter, {CL: 999}), /2 到 120/); assert.throws(() => resolve(inverter, {ZZ: 1}), /沒有參數/); assert.throws(() => resolve(inverter, {CL: NaN}), /數字/);
  },
  'NAND、NOR、AOI22 的真值表與版圖': async () => {
    for (const def of [nand, nor, aoi]) {
      const circuit = resolve(def); assert.deepEqual((await runTests(def.tests, () => circuit)).map(item => item.detail), [undefined]);
      const plan = planLayout(circuit); assert.equal(plan.reason, undefined); assert.deepEqual(checkLayout(plan), []); assert.equal(plan.order.breaks, 0); assert.match(layoutSvg(circuit).svg, /^<svg/);
    }
  },
  '版圖畫錯時核對會失敗': () => {
    for (const def of [inverter, nand, aoi]) {
      const circuit = resolve(def), {shapes} = planLayout(circuit);
      shapes.forEach((shape, index) => {
        if (!['metal1', 'metal2', 'contact', 'via'].includes(shape.layer)) return;
        const plan = planLayout(circuit); plan.shapes.splice(index, 1);
        const stub = shape.x2 === plan.width - 34; // 只通往輸出標籤的短線，少了不影響接線
        if (!stub) assert.notDeepEqual(checkLayout(plan), [], `${def.id} 少了第 ${index} 塊 ${shape.layer} 卻沒發現`);
      });
      const shorted = planLayout(circuit); shorted.shapes.push({layer: 'metal1', x1: 20, y1: 14, x2: 34, y2: shorted.height - 14}); assert.match(checkLayout(shorted).join(), /短路/);
    }
  },
  '畫不出的版圖會說明原因': () => {
    const pass = gate([['N1', 'Y', 'G', 'A']], ['A', 'G']); assert.match(layoutSvg(resolve(pass)).reason, /沒有可以自動排版圖/); assert.match(schematicSvg(resolve(pass)).svg, /data-part="N1"/);
  },
  '接錯的電路不會通過，也不會交回上一次的波形': async () => {
    await transient(resolve(inverter));
    const broken = change(def => { def.parts[1].g = '0'; }), report = await runTests(broken.tests, at => resolve(broken, at));
    assert.ok(report.every(item => !item.pass)); assert.match(report[0].detail, /A＝1 時，Y 應為 0/); assert.match(measure(await transient(resolve(broken)), 'tpHL').error, /0 次/);
    const {result} = await simulate('bad deck\nM1 a b c\n.op\n.end'); assert.doesNotMatch(result.header, /bad deck/);
  },
  '沒填的預期值不算通過': async () => { const blank = change(def => { def.tests = [{name: 't', why: 'w', vectors: [{A: 0, Y: null}]}]; }); assert.equal((await runTests(blank.tests, () => resolve(blank)))[0].pass, false); },
  '條件只改它寫到的地方': () => {
    const base = flatten(order), swapped = flatten(order, 'b-last-cx');
    assert.equal(base.cases, undefined); assert.deepEqual(Object.keys(base.params), ['CL']); assert.deepEqual(Object.keys(swapped.params), ['CL', 'CX']); assert.deepEqual(swapped.parts.slice(0, base.parts.length), base.parts);
    const source = id => swapped.stimuli.find(item => item.id === id); assert.equal(source('VA').dc, 1.8); assert.equal(source('VA').pulse, undefined); assert.ok(source('VB').pulse); assert.equal(source('VB').dc, undefined);
    assert.equal(resolve(shifter, {}, 'v055').params.VL.value, .55); assert.equal(resolve(shifter, {VL: .7}, 'v055').params.VL.value, .7); assert.equal(order.cases['a-last'].label, 'A 最後，X 不加電容');
  },
  '拒絕不合格式的條件': () => {
    const bad = [[def => { def.cases = {}; }, /1 到 8/], [def => { def.cases['x y'] = {label: 'x'}; }, /不能用/], [def => { delete def.cases.v055.label; }, /缺少 label/], [def => { def.cases.v055.set.NO = 1; }, /沒有宣告/], [def => { def.cases.v055.set.VL = 9; }, /之間/], [def => { def.cases.v055.parts = [{id: 'MNL', g: 'bad net'}]; }, /網路名/], [def => { def.cases.v055.parts = [{g: 'A'}]; }, /要有 id/], [def => { def.tests[0].case = 'zz'; }, /沒有的條件/], [def => { def.figures.v055.cases = ['zz']; }, /沒有的條件/],
      [def => { def.lesson.page = '//evil.example/'; }, /page/], [def => { def.lesson.page = 'javascript:alert(1)'; }, /page/], [def => { def.lesson.old = '../../x'; }, /old/], [def => { def.measures.x = {min: 'v(X)', unit: 'V'}; }, /within|清單/], [def => { def.watch = ['<b>']; }, /watch/]];
    for (const [work, message] of bad) assert.throws(() => resolve(change(work, shifter)), message);
    assert.throws(() => resolve(shifter, {}, 'zz'), /沒有條件/); assert.throws(() => resolve(inverter, {}, 'zz'), /沒有條件/); assert.throws(() => resolve(shifter, {}, 'constructor'), /沒有條件/);
  },
  '時間窗最低值和逐點找的最低點相同': async () => {
    const wave = await transient(resolve(sharing, {}, 'hold-keeper')), slow = Math.min(...wave.t.map((t, i) => t >= 1.9e-9 && t <= 4.9e-9 ? wave.values['v(D)'][i] : Infinity));
    assert.equal(measure(wave, 'dMin').value, slow); assert.ok(measure(wave, 'dMin').value < measure(wave, 'd48').value - .5);
    const late = await transient(resolve(change(def => { def.measures.dMin.within = ['3n', '4.9n']; }, sharing), {}, 'hold-keeper')); assert.ok(measure(late, 'dMin').value > slow + .3);
  },
  '沒有跨越可以是正確結果，跨越了就不通過': async () => {
    const quiet = [{name: 't', why: 'w', expect: {yUp: null}}], run = key => runTests(quiet, () => resolve(shifter, {}, key));
    assert.equal((await run('v055'))[0].pass, true); const [crossed] = await run('v100'); assert.equal(crossed.pass, false); assert.match(crossed.detail, /應該沒有跨越/);
    const twice = change(def => { def.measures.yUp.cross = 'v(A) rise 0.3'; def.stimuli[1].pwl = [['0', 0], ['1n', 1], ['2n', 0], ['3n', 1]]; }, shifter); const got = measure(await transient(resolve(twice)), 'yUp'); assert.match(got.error, /2 次/); assert.equal(got.none, undefined);
  },
  '跨電路比較圖：輸入不同時各畫一條，相同時只畫一條': async () => {
    const count = (svg, trace) => svg.split(`data-trace="v(${trace})"`).length - 1, draw = async (def, keys, traces) => waveSvg(await Promise.all(keys.map(async key => transient(resolve(def, {}, key)))), {traces: traces.map(net => `v(${net})`), window: ['0n', '6n'], names: keys}).svg;
    const swapped = await draw(order, ['a-last', 'b-last'], ['A', 'Y']); assert.equal(count(swapped, 'A'), 2); assert.equal(count(swapped, 'Y'), 2);
    const keeper = await draw(sharing, ['hold', 'hold-keeper'], ['A', 'D']); assert.equal(count(keeper, 'A'), 1); assert.equal(count(keeper, 'D'), 2);
  },
  '內部節點的電容接在節點上，長小數會縮短': () => {
    const svg = schematicSvg(resolve(order, {}, 'b-last-cx')).svg; assert.match(svg, />6\.67 fF</); assert.doesNotMatch(svg, /6\.666/); assert.equal(svg.split('>CX<').length, 2); assert.equal(svg.split('>X<').length, 2);
    const tall = schematicSvg(resolve(shifter), {row: 350}).svg, flat = schematicSvg(resolve(shifter)).svg, size = text => /viewBox="0 0 (\S+) (\S+)"/.exec(text).slice(1).map(Number); assert.ok(size(tall)[0] <= 350 && size(tall)[1] > size(flat)[1] * 2);
  },
  '電阻電容線照接線畫成連在一起的電路': () => {
    const rc = (parts, nets = ['A', 'N']) => resolve({v: 1, id: 'rc', title: 'rc', use: 'teach-180@1', parts, stimuli: nets.map(net => ({id: 'V' + net, p: net, dc: 0})), runs: {tran: {step: '1p', stop: '1n'}}}), r = (id, p, n) => ({id, kind: 'res', p, n, value: 2000}), c = (id, p, n = '0') => ({id, kind: 'cap', p, n, value: 10});
    // 從圖上的導線還原接線：同一條線要連得起來，不同的線不能碰到；每個元件的兩端要落在定義寫的線上。
    const check = circuit => {
      const svg = schematicSvg(circuit).svg, wires = [...svg.matchAll(/<path d="M([^"]+)"[^>]*data-net="([^"]+)"/g)].map(([, d, net]) => ({net, points: d.split('L').map(point => point.split(' ').map(Number))}));
      const on = ([x, y], {points}) => points.slice(1).some(([bx, by], i) => { const [ax, ay] = points[i]; return x >= Math.min(ax, bx) - .01 && x <= Math.max(ax, bx) + .01 && y >= Math.min(ay, by) - .01 && y <= Math.max(ay, by) + .01; }), touch = (a, b) => a.points.some(point => on(point, b)) || b.points.some(point => on(point, a));
      for (const [i, a] of wires.entries()) for (const b of wires.slice(i + 1)) if (a.net !== b.net) assert.ok(!touch(a, b), `${a.net} 碰到 ${b.net}`);
      for (const net of new Set(wires.map(wire => wire.net))) if (net !== '0') { const own = wires.filter(wire => wire.net === net), reached = [own[0]]; for (const wire of reached) for (const next of own) if (!reached.includes(next) && touch(wire, next)) reached.push(next); assert.equal(reached.length, own.length, net + ' 斷開'); }
      const live = schematicSvg(circuit, {live: true}).svg;
      for (const part of circuit.parts) for (const pin of ['p', 'n']) { const at = new RegExp(`data-pin="${part.id}\\.${pin}".*?cx="(\\S+?)" cy="(\\S+?)"`).exec(live); assert.ok(at, part.id + pin); const hit = wires.filter(wire => on([Number(at[1]), Number(at[2])], wire)).map(wire => wire.net); assert.deepEqual([...new Set(hit)], [part[pin]], `${part.id}.${pin}`); }
      return svg;
    };
    const coupling = load('line-coupling'), y = svg => Number(/data-part="CC".*?<circle cx="\S+" cy="(\S+?)"/.exec(svg)[1]), far = svg => Number(/data-part="CC".*data-net="N"[^>]*>/.exec(svg)?.[0].match(/L\S+ (\S+?)" /g)?.at(-1).match(/ (\S+?)"/)[1]);
    for (const key of caseKeys(coupling)) { const svg = check(resolve(coupling, {}, key)); assert.ok(far(svg) < y(svg)); assert.equal(chain(resolve(coupling, {}, key)).length, 1); }
    check(rc([r('R1', 'A', 'X'), r('R2', 'Y', 'X'), c('C1', 'X'), c('C2', '0', 'Y'), c('CLONGNAME', 'Y'), c('CC', 'N', 'Y')])); check(rc([r('RD', 'A', 'Y'), c('CG', 'Y'), c('CC', 'Y')], ['A']));
    // 接到別處時，圖要跟著變；不是一條線的接法就退回逐個畫。
    assert.notEqual(check(rc([r('RD', 'A', 'Y'), c('CG', 'Y'), c('CC', 'Y')], ['A'])), check(rc([r('RD', 'A', 'Y'), c('CG', 'Y'), c('CC', 'Y', 'N')])));
    for (const parts of [[r('R1', 'A', 'Y'), r('R2', 'A', 'Z'), c('C1', 'Y')], [r('R1', 'A', 'Y'), c('C1', 'A')], [r('R1', 'A', 'Y'), c('C1', 'A', 'Y')], [r('R1', 'A', 'Y'), r('R2', 'Y', '0')], [r('R1', 'A', 'N'), c('C1', 'N')], [r('R1', 'A', 'X'), r('R2', 'X', 'Y'), r('R3', 'Y', 'A')]]) { const circuit = rc(parts); assert.equal(chain(circuit), null, JSON.stringify(parts)); for (const part of parts) assert.match(schematicSvg(circuit).svg, new RegExp(`>${part.id}<`)); }
    assert.equal(chain(resolve(load('branch-sizing'))), null);
  },
  '傳輸閘照接線畫：並聯、共用輸出、閘極接對控制線': () => {
    const mos = (id, d, g, s) => ({id, kind: id[1] === 'P' ? 'pmos' : 'nmos', d, g, s, b: id[1] === 'P' ? 'VDD' : '0', w: 1, l: .18}), cut = (parts, nets, work) => resolve(change(def => work?.(def), {v: 1, id: 'pass', title: 'pass', use: 'teach-180@1', parts, stimuli: [{id: 'VDD', p: 'VDD', dc: 1.8, supply: true}, ...nets.map(net => ({id: 'V' + net, p: net, dc: 0}))], runs: {tran: {step: '5p', stop: '1n'}}}));
    const within = ([x, y], {points}) => points.slice(1).some(([bx, by], i) => { const [ax, ay] = points[i]; return x >= Math.min(ax, bx) - .01 && x <= Math.max(ax, bx) + .01 && y >= Math.min(ay, by) - .01 && y <= Math.max(ay, by) + .01; }), meet = (a, b) => a.points.some(point => within(point, b)) || b.points.some(point => within(point, a));
    const check = (circuit, joined) => {
      const svg = schematicSvg(circuit).svg, live = schematicSvg(circuit, {live: true}).svg, wires = [...svg.matchAll(/<path d="M([^"]+)"[^>]*data-net="([^"]+)"/g)].map(([, d, net]) => ({net, points: d.split('L').map(point => point.split(' ').map(Number))}));
      for (const [i, a] of wires.entries()) for (const b of wires.slice(i + 1)) if (a.net !== b.net) assert.ok(!meet(a, b), `${a.net} 碰到 ${b.net}`);
      for (const net of joined) { const own = wires.filter(wire => wire.net === net), reached = [own[0]]; for (const wire of reached) for (const next of own) if (!reached.includes(next) && meet(wire, next)) reached.push(next); assert.equal(reached.length, own.length, net + ' 斷開'); }
      for (const part of circuit.parts) for (const pin of part.kind.endsWith('mos') ? ['d', 'g', 's'] : ['p', 'n']) { const at = new RegExp(`data-pin="${part.id}\\.${pin}".*?cx="(\\S+?)" cy="(\\S+?)"`).exec(live); assert.ok(at, part.id + pin); assert.deepEqual([...new Set(wires.filter(wire => within([Number(at[1]), Number(at[2])], wire)).map(wire => wire.net))], [part[pin]], `${part.id}.${pin}`); }
    };
    const single = load('pass-gate'), mux = load('tg-mux2'); check(resolve(single), ['D', 'YN', 'YT']); for (const key of caseKeys(mux)) check(resolve(mux, {}, key), ['D0', 'D1', 'Y']);
    for (const key of ['hold', 'leak']) check(resolve(load('tg-latch'), {}, key), []); // 平台頁：閘級圖加上每顆電晶體，每個接腳都要在
    assert.deepEqual(passes(resolve(mux)).map(({from, to, nmos, pmos}) => [from, to, nmos.id, pmos.id]), [['D0', 'Y', 'MN0', 'MP0'], ['D1', 'Y', 'MN1', 'MP1']]);
    // 源極和汲極對調、只有 PMOS、三選一也畫得出來。
    check(cut([mos('MN1', 'A', 'G', 'Y'), mos('MP1', 'Y', 'H', 'B'), mos('MN2', 'Y', 'H', 'C'), mos('MP2', 'C', 'G', 'Y')], ['A', 'B', 'C', 'G', 'H']), ['A', 'B', 'C', 'Y']);
    // 不是這種接法就退回逐個畫，元件一個都不能少。
    for (const [parts, nets, work] of [[[mos('MN1', 'A', 'G', 'X'), mos('MN2', 'X', 'G', 'Y')], ['A', 'G']], [[mos('MN1', 'A', 'G', 'B')], ['A', 'B', 'G']], [[mos('MN1', 'Y', 'G', '0')], ['G']], [[mos('MN1', 'A', 'G', 'Y')], ['A', 'G'], def => { def.parts[0].b = 'A'; }], [[mos('MN1', 'A', 'G', 'Y'), mos('MN2', 'B', 'G', 'Y'), mos('MN3', 'A', 'G', 'Z')], ['A', 'B', 'G']]]) { const circuit = cut(parts, nets, work); assert.equal(passes(circuit), null, JSON.stringify(parts)); for (const part of parts) assert.match(schematicSvg(circuit).svg, new RegExp(`>${part.id}<`)); }
    for (const def of [inverter, order, sharing, shifter, load('domino-cascade')]) assert.equal(passes(resolve(def)), null, def.id);
    const named = schematicSvg(resolve(mux), mux.figures.circuit).svg; assert.match(named, />S̄</); assert.doesNotMatch(named, />SB</); assert.match(named, /data-net="SB"/); assert.match(schematicSvg(resolve(mux)).svg, />SB</);
  },
  '回授迴路照接線畫：從圖上還原每個符號的輸入、輸出和控制線': () => {
    const def = load('tg-latch'), at = (d, id) => d.parts.find(part => part.id === id), number = (tag, name) => Number(new RegExp(` ${name}="([-\\d.]+)"`).exec(tag)[1]);
    const read = svg => { // 只看幾何位置：方塊左右兩邊是通道，上面是 NMOS 閘極，下面圓圈是 PMOS 閘極；三角形底邊是輸入，尖端圓圈外側是輸出。
      const wires = [...svg.matchAll(/<path d="M([^"]+)"[^>]*data-net="([^"]+)"/g)].map(([, d, net]) => ({net, points: d.split('L').map(point => point.split(' ').map(Number))}));
      const on = ([x, y], {points}) => points.slice(1).some(([bx, by], i) => { const [ax, ay] = points[i]; return x >= Math.min(ax, bx) - .01 && x <= Math.max(ax, bx) + .01 && y >= Math.min(ay, by) - .01 && y <= Math.max(ay, by) + .01; });
      const touching = point => [...new Set(wires.filter(wire => on(point, wire)).map(wire => wire.net))], sides = ({points}) => points.slice(1).map((point, i) => [points[i], point]);
      const cross = (a, b) => sides(a).some(([p, q]) => sides(b).some(([r, s]) => [0, 1].every(k => Math.min(p[k], q[k]) <= Math.max(r[k], s[k]) + .01 && Math.min(r[k], s[k]) <= Math.max(p[k], q[k]) + .01)));
      const gates = Object.fromEntries([...svg.matchAll(/<g data-gate="([^"]+)">(.*?)<\/g>/g)].map(([, ids, body]) => {
        const circle = /<circle[^>]*>/.exec(body)[0], cx = number(circle, 'cx'), cy = number(circle, 'cy'), r = number(circle, 'r'), box = /<rect[^>]*>/.exec(body)?.[0];
        if (box) { const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(name => number(box, name)); return [ids, {left: touching([x, y + h / 2]), right: touching([x + w, y + h / 2]), n: touching([x + w / 2, y]), p: touching([cx, cy + r])}]; }
        const [, bx, tip] = /d="M([-\d.]+) [^L]*L([-\d.]+) /.exec(body).map(Number); return [ids, {in: touching([bx, cy]), out: touching([cx + Math.sign(tip - bx) * r, cy])}];
      }));
      const split = [...new Set(wires.map(wire => wire.net))].filter(net => { const own = wires.filter(wire => wire.net === net), reached = [own[0]]; for (const wire of reached) for (const next of own) if (!reached.includes(next) && cross(wire, next)) reached.push(next); return reached.length !== own.length; });
      return {gates, split, clash: wires.flatMap((a, i) => wires.slice(i + 1).filter(b => b.net !== a.net && cross(a, b)).map(b => a.net + '×' + b.net))};
    };
    const agrees = (d, key) => {
      const circuit = resolve(d, {}, key), {gates, split, clash} = read(schematicSvg(circuit, {gates: true}).svg), part = id => circuit.parts.find(item => item.id === id);
      assert.deepEqual(clash, []); assert.deepEqual(split.filter(net => !['EN', 'ENB'].includes(net)), []); // EN、EN 反相各在兩處標名，其餘每條線都要連成一條，回授也是
      assert.deepEqual(Object.keys(gates).flatMap(ids => ids.split(' ')).sort(), circuit.parts.filter(item => item.kind.endsWith('mos')).map(item => item.id).sort());
      for (const [ids, found] of Object.entries(gates)) {
        const [a, b] = ids.split(' ').map(part);
        if (found.in) assert.deepEqual(found, {in: [a.g], out: [a.d]}, ids); else { assert.deepEqual([...found.left, ...found.right].sort(), [a.d, a.s].sort(), ids); assert.deepEqual([found.n, found.p], [[a.g], [b.g]], ids); }
      }
    };
    for (const key of caseKeys(def)) agrees(def, key);
    // 源極和汲極對調、元件順序換過、控制線接反，都要照實畫。
    agrees(change(d => { for (const id of ['MNIN', 'MPFB']) { const item = at(d, id); [item.d, item.s] = [item.s, item.d]; } d.parts.reverse(); }, def), 'hold');
    agrees(change(d => { at(d, 'MNFB').g = 'EN'; at(d, 'MPFB').g = 'ENB'; }, def), 'hold');
    agrees(change(d => { at(d, 'MNFB').d = at(d, 'MPFB').d = 'Q'; }, def), 'hold'); // 回授改從 Q 接回仍是一圈，FB 變成輸出
    const circuit = resolve(def, {}, 'hold'), text = schematicSvg(circuit, def.figures.circuit).svg; for (const word of ['TG IN', 'TG FB', 'X\u0305', 'EN\u0305', '回授端', '對地：X、X\u0305、回授端 各 3 fF；Q 10 fF', '寬度：NMOS 1 µm，PMOS 2 µm']) assert.ok(text.includes(`>${word}<`), word);
    assert.match(schematicSvg(resolve(def, {}, 'leak')).svg, /X 200 kΩ/);
    // 回授沒接好就不是這種電路：不能畫成一圈，文章產圖要失敗。
    for (const [why, work] of Object.entries({'回授接到別的線': d => { at(d, 'MNFB').s = at(d, 'MPFB').s = 'Z'; }, '回授少一顆 PMOS': d => { d.parts = d.parts.filter(part => part.id !== 'MPFB'); }, '回授只繞一級': d => { at(d, 'MNFB').d = at(d, 'MPFB').d = 'XB'; }, '回授反相器接錯輸入': d => { at(d, 'MP2').g = at(d, 'MN2').g = 'X'; }, '輸出反相器接 X': d => { at(d, 'MP3').g = at(d, 'MN3').g = 'X'; }, '電容跨在兩點': d => { at(d, 'CX').n = 'Q'; }})) {
      const bad = resolve(change(work, def), {}, 'hold'); assert.equal(latch(bad), null, why); assert.throws(() => schematicSvg(bad, {gates: true}), /畫不出閘級圖/, why); for (const part of bad.parts) assert.match(schematicSvg(bad).svg, new RegExp(`>${part.id}<`), why);
    }
    for (const id of ['inv-load', 'pass-gate', 'tg-mux2', 'nand-order', 'level-shifter', 'domino-cascade', 'line-coupling', 'branch-sizing']) assert.equal(latch(resolve(load(id))), null, id);
    // 傳輸閘接在反相器輸出上，也要分得出三級反相器；原本就不成級的電路照舊。
    assert.deepEqual(analyse(circuit).stages.map(stage => stage.out), ['XB', 'FB', 'Q']); assert.deepEqual(analyse(resolve(load('tg-mux2'))).stages.map(stage => stage.out), ['SB']);
    assert.throws(() => resolve(change(d => { d.figures.circuit.gates = 1; }, def)), /gates/);
  },
  '導通狀態圖：開關、輸出、接線都和定義相同，也和舊圖、課文相同': () => {
    const site = new URL('../../site/', import.meta.url), old = {'nor2#s00': 'nor-ab00', 'nor2#s01': 'nor-ab01', 'aoi21#s110': 'a5-aoi21-110', 'oai21#s110': 'a5-oai21-110'};
    // 只看圖面：每個元件那一組裡的文字和粗線，加上輸入、輸出旁寫的 0／1。
    const read = svg => ({on: Object.fromEntries([...svg.matchAll(/<g data-part="([^"]+)">(.*?)<\/g>/g)].map(([, id, body]) => { const word = />(ON|OFF)</.exec(body)[1]; assert.equal(body.includes(`data-on="${id}"`), word === 'ON', id); return [id, [word === 'ON', />(\w+＝[01])</.exec(body)?.[1]]]; })), y: />Y＝([01])</.exec(svg)?.[1]});
    const within = ([x, y], {points}) => points.slice(1).some(([bx, by], i) => { const [ax, ay] = points[i]; return x >= Math.min(ax, bx) - .01 && x <= Math.max(ax, bx) + .01 && y >= Math.min(ay, by) - .01 && y <= Math.max(ay, by) + .01; }), meet = (a, b) => a.points.some(point => within(point, b)) || b.points.some(point => within(point, a));
    for (const id of ['nor2', 'aoi21', 'oai21', 'aoi22', 'oai31']) {
      const def = load(id), circuit = resolve(def), mos = circuit.parts.filter(part => part.kind.endsWith('mos')), rows = def.tests.find(test => test.vectors).vectors; assert.equal(rows.length, 2 ** circuit.stimuli.filter(item => !item.supply).length);
      for (const {Y, ...state} of rows) { // 真值表另外用模擬驗過，所以圖上的 Y 等於這裡的 Y，就等於模擬結果。
        const got = read(schematicSvg(circuit, {state}).svg); assert.equal(got.y, String(Y), id + JSON.stringify(state));
        assert.deepEqual(got.on, Object.fromEntries(mos.map(part => [part.id, [part.kind === 'nmos' ? state[part.g] === 1 : state[part.g] === 0, `${part.g}＝${state[part.g]}`]])));
      }
      const live = schematicSvg(circuit, {state: def.figures[Object.keys(def.figures)[0]].state, live: true}).svg, wires = [...live.matchAll(/<path d="M([^"]+)"[^>]*data-net="([^"]+)"/g)].map(([, d, net]) => ({net, points: d.split('L').map(point => point.split(' ').map(Number))}));
      for (const [i, a] of wires.entries()) for (const b of wires.slice(i + 1)) if (a.net !== b.net) assert.ok(!meet(a, b), `${id} ${a.net} 碰到 ${b.net}`);
      for (const net of new Set(wires.map(wire => wire.net))) if (!def.watch.includes(net) || net === 'Y') { const own = wires.filter(wire => wire.net === net), reached = [own[0]]; for (const wire of reached) for (const next of own) if (!reached.includes(next) && meet(wire, next)) reached.push(next); assert.equal(reached.length, own.length, `${id} ${net} 斷開`); }
      for (const part of mos) for (const pin of ['d', 'g', 's']) { const at = new RegExp(`data-pin="${part.id}\\.${pin}".*?cx="(\\S+?)" cy="(\\S+?)"`).exec(live); assert.deepEqual([...new Set(wires.filter(wire => within([Number(at[1]), Number(at[2])], wire)).map(wire => wire.net))], [part[pin]], `${id} ${part.id}.${pin}`); }
    }
    // 換掉的四張舊圖：每顆電晶體開或關要相同。課文的圖名、圖說寫的輸入和輸出也要和圖相同。
    for (const [reference, file] of Object.entries(old)) {
      const [id, name] = reference.split('#'), def = load(id), spec = def.figures[name], got = read(schematicSvg(resolve(def), spec).svg), before = readFileSync(new URL(`digital-integrated-circuits/measurements/${file}.svg`, site), 'utf8');
      assert.deepEqual(Object.fromEntries(Object.entries(got.on).map(([part, [on]]) => [part, on])), Object.fromEntries([...before.matchAll(/data-device="(\w+)" data-type="\w" data-state="(on|off)"/g)].map(match => ['M' + match[1], match[2] === 'on'])), reference);
      const html = readFileSync(new URL(Object.keys(expected).find(page => expected[page].figures.includes(reference)), site), 'utf8'), [, slot, caption] = new RegExp(`data-platform-figure="([^"]+)" data-elab="${reference}".*?<figcaption>(.*?)</figcaption>`, 's').exec(html), bits = Object.values(spec.state);
      assert.ok(slot.includes(bits.join('')) || slot.includes(Object.entries(spec.state).map(([net, value]) => `${net}＝${value}`).join('、')), slot); const said = /輸出為 ([01])/.exec(caption)?.[1] ?? (/通到 GND/.test(caption) ? '0' : /接到 VDD/.test(caption) ? '1' : undefined); assert.equal(said, got.y, caption); assert.ok(spec.alt.includes(`Y＝${got.y}`), spec.alt);
    }
    // AOI22、OAI31 的四張舊圖已經被平台圖檔取代，開關狀態抄在這裡（順序是 P1–P4、N1–N4）。圖檔要和課文的圖來自同一份定義，圖說的連結要連得到對應的輸入。
    const four = readFileSync(new URL('digital-integrated-circuits/aoi-oai/index.html', site), 'utf8'), plainText = four.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, '');
    for (const [id, bits, was] of [['aoi22', '1010', '01011010'], ['aoi22', '0011', '11000011'], ['oai31', '1110', '00011110'], ['oai31', '0011', '11000011']]) {
      const def = load(id), circuit = resolve(def), spec = def.figures['s' + bits], saved = readFileSync(new URL(`digital-integrated-circuits/measurements/${spec.file}`, site), 'utf8'), got = read(saved), order = ['MP1', 'MP2', 'MP3', 'MP4', 'MN1', 'MN2', 'MN3', 'MN4'];
      assert.equal(order.map(part => Number(got.on[part][0])).join(''), was, id + bits); assert.equal(spec.file, `${id}-${bits}.svg`); assert.equal(Object.values(spec.state).join(''), bits); assert.ok(spec.alt.includes(`Y＝${got.y}`)); assert.match(saved, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[^"]+" role="img" /);
      assert.deepEqual(got, read(schematicSvg(circuit, spec).svg)); assert.ok(four.includes(`/measurements/${spec.file}">${spec.file.endsWith('0011.svg') ? '看 0011 的下拉' : '開原尺寸圖'}</a>`), spec.file);
      const part = plainText.slice(plainText.indexOf(id.toUpperCase() + ' 做的是')), said = new RegExp(`${bits}[^。]*?Y＝([01])`).exec(part)?.[1]; assert.equal(said, got.y, id + bits + ' 正文');
    }
    for (const [name, spec] of Object.entries(load('aoi22').figures).concat(Object.entries(load('oai31').figures))) if (name !== 's0011') assert.match(four, new RegExp(`data-platform-figure="\\w+ 的 ${Object.values(spec.state).join('')} 導通狀態" data-elab="\\w+#${name}"`));
    // 自查題的四組答案也要和真值表相同。
    for (const [id, bits, y] of [['aoi22', '1001', 1], ['aoi22', '1100', 0], ['oai31', '0001', 1], ['oai31', '0101', 0]]) { const row = load(id).tests[0].vectors.find(item => [item.A, item.B, item.C, item.D].join('') === bits); assert.equal(row.Y, y); assert.match(plainText, new RegExp(`${id.toUpperCase()}：[^\n]*${bits} 時[^。；]*Y＝${y}`)); }
    // 兩組並聯串在一起時中間要留一段；三顆並排時欄距縮小，寬度放得進手機。
    const level = (svg, id) => Number(new RegExp(`data-part="${id}".*?data-channel="${id}"`).exec(svg)[0].match(/<path d="M\S+ (\S+?)L/g).at(-1).match(/ (\S+?)L/)[1]), pair = schematicSvg(resolve(load('aoi22')), load('aoi22').figures.s1010).svg; assert.equal(level(pair, 'MP3') - level(pair, 'MP1'), 112); assert.equal(level(pair, 'MN2') - level(pair, 'MN1'), 84);
    assert.ok(Number(/viewBox="0 0 (\S+)/.exec(schematicSvg(resolve(load('oai31')), load('oai31').figures.s1110).svg)[1]) <= 403);
    for (const name of ['../x.svg', 'x.html', 'a/b.svg', 'X.svg', 1]) assert.throws(() => resolve(change(d => { d.figures.s1010.file = name; }, load('aoi22'))), /file/);
    // 並聯支路照定義的先後由左排到右：AOI21 的 A、B 在左，C 在右，和舊圖相同。
    const spot = (svg, id) => Number(new RegExp(`data-part="${id}".*?data-channel="${id}"`).exec(svg)[0].match(/<path d="M(\S+) /g).at(-1).slice(10)), and = schematicSvg(resolve(load('aoi21')), load('aoi21').figures.s110).svg; assert.ok(spot(and, 'MN1') < spot(and, 'MN3') && spot(and, 'MN2') < spot(and, 'MN3'));
    // 寫錯的圖要擋下。
    const def = load('nor2'), bad = (work, message) => assert.throws(() => resolve(change(work, def)), message);
    bad(d => { delete d.figures.s01.state.B; }, /每個輸入/); bad(d => { d.figures.s01.state.B = 2; }, /每個輸入/); bad(d => { d.figures.s01.state.Y = 0; }, /每個輸入/); bad(d => { d.figures.s01.state = {A: 1, B: 0}; }, /替代文字要寫出 A＝1/); bad(d => { d.figures.s01.gates = true; }, /只能選一種/);
    const wrong = (work, from = def, state = {A: 0, B: 1}) => switches(resolve(change(work, from), {}), state), cut = (d, id) => { d.parts = d.parts.filter(part => part.id !== id); };
    assert.throws(() => wrong(d => { d.parts.find(part => part.id === 'MN2').g = 'A'; }), /都沒有接通/); assert.throws(() => wrong(d => { d.parts.find(part => part.id === 'MP2').g = 'A'; }), /同時接通/); assert.throws(() => wrong(() => {}, def, {A: 0}), /沒有給 0 或 1/);
    for (const other of ['tg-mux2', 'tg-latch', 'level-shifter', 'domino-cascade', 'charge-sharing']) assert.throws(() => switches(resolve(load(other)), {}), /標不出導通狀態/, other);
    assert.throws(() => wrong(d => cut(d, 'MP1')), /標不出導通狀態/); assert.doesNotMatch(schematicSvg(resolve(def)).svg, />O(N|FF)<|＝[01]</);
  },
  '直流掃描：讀值和手算的電流平衡相同，曲線、接線和課文一致': async () => {
    const pseudo = load('pseudo-nmos'), page = readFileSync(new URL('../../site/digital-integrated-circuits/pseudo-nmos/index.html', import.meta.url), 'utf8'), plainText = page.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, '');
    assert.match(toDeck(resolve(pseudo)), /^\.dc VVA 0 1\.8 0\.001$/m); assert.doesNotMatch(toDeck(resolve(pseudo)), /\.tran/); assert.match(toDeck(resolve(pseudo), {vector: {A: 1}}), /^\.op$/m);
    // 不靠引擎：PMOS 飽和、NMOS 在線性區，兩邊電流相等時的 Y。含通道長度調變。模型參數以 27 °C 為準，模擬在 25 °C，電流會差不到 1%，這裡照這個幅度容許。
    const balance = width => { const up = y => .5 * 55e-6 * width / .18 * 1.35 ** 2 * (1 + .04 * (1.8 - y)), down = y => 110e-6 / .18 * (1.35 * y - y * y / 2) * (1 + .04 * y); let lo = 0, hi = .45; for (let i = 0; i < 60; i++) { const y = (lo + hi) / 2; down(y) < up(y) ? lo = y : hi = y; } return [lo, up(lo) * 1e6]; };
    const widths = [.25, .5, 1], waves = await Promise.all(widths.map(WP => waveform(resolve(pseudo, {WP}))));
    waves.forEach((wave, index) => {
      const [y, amps] = balance(widths[index]), {t, values} = wave; assert.ok(Math.abs(measure(wave, 'vol').value - y) < .002, `${measure(wave, 'vol').value} ${y}`); assert.ok(Math.abs(measure(wave, 'idd').value - amps) < amps * .01);
      assert.equal(t.length, 1801); assert.ok(t.every((at, i) => Math.abs(at - values['v(A)'][i]) < 1e-9)); assert.ok(values['v(Y)'][0] > 1.799); assert.ok(Math.abs(Math.abs(values['id(MP1)'].at(-1)) - values['id(MN1)'].at(-1)) < 1e-9); // 橫軸就是 A；上下兩顆電流相同
      assert.ok(values['v(Y)'].every((volt, i, list) => !i || volt <= list[i - 1] + 1e-9));
    });
    // 圖上三條線的終點就是表格的三個低電位。
    const svg = waveSvg(waves, {...pseudo.figures.vtc, names: ['0.25 µm', '0.5 µm', '1 µm']}).svg, axis = ticks(svg), ends = drawn(svg, 'v(Y)').map(points => (axis['0.0'] - points.at(-1)[1]) / (axis['0.0'] - axis['1.8']) * 1.8), table = ['0.093', '0.191', '0.413'];
    ends.forEach((end, i) => assert.ok(Math.abs(end - table[i]) < .003, `${end} ${table[i]}`)); assert.equal(ends.length, 3); assert.match(svg, />輸入 A（V）</); assert.match(svg, />輸出（V）</); assert.doesNotMatch(svg, /時間/); for (const tick of ['0.5', '1.0', '1.5']) assert.ok(svg.includes(`>${tick}<`));
    assert.match(waveSvg(waves, {...pseudo.figures.vtc, at: [1.5]}).svg, />1\.5 V</);
    // 課文沒有綁定、但由表格算出來的字：268 µW、0.20 V 規格前兩種通過。
    assert.equal((1.8 * measure(waves[1], 'idd').value).toFixed(0), '268'); assert.match(plainText, /P＝1\.8 V×149\.11 µA≈268 µW/); assert.deepEqual(waves.map(wave => measure(wave, 'vol').value <= .2), [true, true, false]); assert.match(plainText, /規格是 0\.20 V，前兩種通過，最寬的一種超過規格/);
    // 接線圖：相對閘寬由定義算出，PMOS 閘極畫接地符號；替代文字不合就擋下。
    const effort = pseudo.figures.effort, circuit = resolve(pseudo), drawing = schematicSvg(circuit, effort).svg, part = id => new RegExp(`<g data-part="${id}">.*?</g>`).exec(drawing)[0], touching = id => [...new Set([...part(id).matchAll(/data-net="(\w+)"/g)].map(match => match[1]))].sort();
    assert.match(part('MP1'), />P：2\/3</); assert.match(part('MN1'), />N：4\/3</); assert.deepEqual(touching('MP1'), ['0', 'VDD', 'Y']); assert.deepEqual(touching('MN1'), ['0', 'A', 'Y']); assert.doesNotMatch(drawing, /µm|>地</); assert.equal(drawing.match(/<path d="M\S+ \S+L\S+ \S+" [^>]*\/>/g).filter(path => { const [x1, y1, x2, y2] = path.match(/-?[\d.]+/g).map(Number); return y1 === y2 && x2 - x1 === 4; }).length, 2); // 兩個接地符號
    assert.throws(() => schematicSvg(resolve(pseudo, {WP: 1}), effort), /替代文字要寫出「PMOS 寬 4\/3」/); assert.deepEqual([fraction(2 / 3), fraction(2), fraction(.5)], ['2/3', '2', '1/2']); assert.throws(() => fraction(Math.PI), /寫不成/);
    assert.match(schematicSvg(circuit).svg, />W 0\.5 µm</);
    // 寫錯的掃描要擋下。
    const bad = (work, message) => assert.throws(() => resolve(change(work, pseudo)), message);
    bad(d => { d.runs.tran = {step: '5p', stop: '7n'}; }, /選一種/); bad(d => { d.runs = {}; }, /選一種/); bad(d => { d.runs.dc.source = 'VDD'; }, /固定電壓的輸入/); bad(d => { d.runs.dc.source = 'VX'; }, /固定電壓的輸入/); bad(d => { d.stimuli[1] = inverter.stimuli[1]; }, /固定電壓的輸入/);
    bad(d => { d.runs.dc.to = 0; }, /最多/); bad(d => { d.runs.dc.step = 1e-6; }, /最多/); bad(d => { d.runs.dc.step = '1m'; }, /應該是數字/); bad(d => { d.runs.dc.to = 1e5; }, /超出可用範圍/); bad(d => { d.measures.vol.at = '1n'; }, /應該是數字/); bad(d => { d.measures.vol.at = 2; }, /0 到 1\.8 V/); bad(d => { d.measures.vol.unit = 'ps'; }, /不能量時間/);
    bad(d => { d.measures.vol = {from: 'v(A) rise 0.9', to: 'v(Y) fall 0.9', unit: 'V'}; }, /不能量時間/); bad(d => { d.figures.vtc.window = [0, 3]; }, /0 到 1\.8 V/); bad(d => { d.figures.effort.widthUnit = 0; }, /widthUnit/); bad(d => { d.figures.effort.state = {A: 1}; }, /widthUnit/);
    // 反相器的切換點也量得到：穿越時的輸入電壓，單位 V。
    const trip = await waveform(resolve(change(d => { d.measures.half = {cross: 'v(Y) fall 0.9', unit: 'V', digits: 3}; }, pseudo))), {value} = measure(trip, 'half'), at = trip.t.findIndex(item => item >= value); assert.ok(trip.values['v(Y)'][at - 1] > .9 && trip.values['v(Y)'][at] <= .9);
  },
  '電荷分享接線圖：接線和定義相同，綠線真的是回授，名稱和圖說一致': () => {
    const site = new URL('../../site/', import.meta.url), page = readFileSync(new URL('digital-integrated-circuits/dynamic-charge-sharing/index.html', site), 'utf8'), {wiring, keeper} = sharing.figures;
    const within = ([x, y], {points}) => points.slice(1).some(([bx, by], i) => { const [ax, ay] = points[i]; return x >= Math.min(ax, bx) - .01 && x <= Math.max(ax, bx) + .01 && y >= Math.min(ay, by) - .01 && y <= Math.max(ay, by) + .01; }), meet = (a, b) => a.points.some(point => within(point, b)) || b.points.some(point => within(point, a));
    for (const [key, spec] of [['hold', wiring], ['hold-keeper', keeper]]) {
      const circuit = resolve(sharing, {}, key), {svg} = schematicSvg(circuit, {...spec, row: 360, live: true}), wires = [...svg.matchAll(/<path d="M([^"]+)"[^>]*?data-net="([^"]+)"([^>]*)/g)].map(([, d, net, rest]) => ({net, green: rest.includes('data-feedback'), points: d.split('L').map(point => point.split(' ').map(Number))}));
      for (const [i, a] of wires.entries()) for (const b of wires.slice(i + 1)) if (a.net !== b.net) assert.ok(!meet(a, b), `${key} ${a.net} 碰到 ${b.net}`);
      for (const part of circuit.parts) for (const pin of part.kind === 'cap' ? ['p', 'n'] : ['d', 'g', 's']) { const at = new RegExp(`data-pin="${part.id}\\.${pin}".*?cx="(\\S+?)" cy="(\\S+?)"`).exec(svg); assert.deepEqual([...new Set(wires.filter(wire => within([Number(at[1]), Number(at[2])], wire)).map(wire => wire.net))], [part[pin]], `${key} ${part.id}.${pin}`); }
      for (const {net, points} of wires) assert.ok(points.slice(1).every(([x, y], i) => x === points[i][0] || y === points[i][1]), `${key} ${net} 畫斜了`);
      // 每條線自己要連成一片；D 分成兩片，各寫一次 D（第一級輸出、反相器輸入）。VDD 和地用符號表示，不算。
      const pieces = net => { const left = wires.filter(wire => wire.net === net); let count = 0; while (left.length) { const reached = [left.shift()]; count++; for (const wire of reached) for (const next of [...left]) if (meet(wire, next)) { reached.push(next); left.splice(left.indexOf(next), 1); } } return count; };
      assert.deepEqual(['D', 'X', 'F', 'O'].map(pieces), [2, 1, 1, 1], key); assert.equal(svg.match(/>D</g).length, 2); assert.equal(svg.match(/>O</g).length, 1);
      const green = wires.filter(wire => wire.green); assert.equal(green.length, key === 'hold' ? 0 : 1); assert.equal(svg.includes('Mkeep'), key !== 'hold');
      if (green.length) { const right = Math.max(...green[0].points.map(([x]) => x)); assert.equal(green[0].net, 'O'); const [, cx, cy, r] = /data-part="MK".*?<circle cx="(\S+?)" cy="(\S+?)" r="(\S+?)" fill="#fff"/.exec(svg).map(Number), [x, y] = green[0].points.at(-1); assert.ok(y === cy && x >= cx + r && x < cx + r + 1.2, `綠線停在 ${x},${y}，閘極在 ${cx},${cy}`); assert.ok(wires.every(wire => wire.green || wire.points.every(([x]) => x < right - 8)), '綠線要在最右側'); assert.match(svg, new RegExp(`stroke="${COLORS.green}"[^>]*data-feedback="MK"`)); }
      // 320 px 的手機（欄寬 288）字不小於 10 px。
      const width = Number(/viewBox="0 0 (\S+)/.exec(svg)[1]); assert.equal(Math.min(14, ...[...svg.matchAll(/font-size="(\d+)"/g)].map(match => Number(match[1]))), 14); assert.ok(14 * 288 / width >= 10, `${width}`);
      // 圖上的字：寬度和電容照定義，B＝0 是這個條件的真實輸入，¬CLK 在每個轉折點都和 CLK 相反。
      for (const text of ['Mreset', 'B＝0', '¬CLK', '15 fF', '10 fF', '5 fF', '2 µm', '1 µm', ...(green.length ? ['0.15 µm'] : [])]) assert.ok(svg.includes(`>${text}<`), `${key} ${text}`);
      const signal = id => circuit.stimuli.find(item => item.id === id), clock = signal('VCLK').pwl, reset = signal('VRST').pwl, at = (list, time) => { const ns = text => Number(String(text).replace('n', '')), next = list.findIndex(([t]) => ns(t) >= time); if (next < 0) return list.at(-1)[1]; if (!next) return list[0][1]; const [[a, u], [b, v]] = [list[next - 1], list[next]]; return u + (v - u) * (time - ns(a)) / (ns(b) - ns(a)); };
      assert.equal(signal('VB').dc, 0); for (const time of [0, .5, 1, 1.01, 1.02, 3, 5, 5.01, 5.02, 6]) assert.ok(Math.abs(at(clock, time) + at(reset, time) - 1.8) < 1e-9, String(time));
      assert.ok(page.includes(`data-elab="charge-sharing#${key === 'hold' ? 'wiring' : 'keeper'}"`)); assert.ok(page.includes(`/measurements/${spec.file}">開啟原尺寸圖</a>`)); const saved = readFileSync(new URL(`digital-integrated-circuits/measurements/${spec.file}`, site), 'utf8'); assert.match(saved, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[^"]+" role="img"/); assert.equal(saved.includes('data-feedback'), key !== 'hold');
    }
    // 課文的字：綠線、Mkeep、Mreset、15 fF、10 fF。
    for (const text of ['右側綠線由反相器輸出 O 接回 Mkeep 的閘極', '另有一顆 NMOS（Mreset），在預充時清除 X', '令 D 的電容為 15 fF', 'X 的電容為 10 fF', '加 0.15 µm 的 PMOS keeper']) assert.ok(page.includes(text), text);
    // 不是一圈回授就不畫；寫錯的名稱要擋下。
    const loop = (work, id = 'MK') => () => feedbackLoop(resolve(change(work, sharing), {}, 'hold-keeper'), id), patch = d => d.cases['hold-keeper'].parts[0];
    assert.equal(feedbackLoop(resolve(sharing, {}, 'hold-keeper'), 'MK').to.out, 'O'); assert.throws(loop(() => {}, 'MPRE'), /沒有和後一級接成一圈/); assert.throws(loop(d => { patch(d).g = 'A'; }), /沒有和後一級接成一圈/); assert.throws(loop(d => { d.parts.find(part => part.id === 'MBN').g = 'X'; }), /沒有和後一級接成一圈/); assert.throws(loop(d => { patch(d).d = 'X'; }), /沒有和後一級接成一圈/); assert.throws(loop(d => { for (const part of d.parts) if (/^MB/.test(part.id)) part.g = 'X'; }), /沒有和後一級接成一圈/);
    const bad = (work, message) => assert.throws(() => resolve(change(work, sharing), {}, 'hold-keeper'), message);
    bad(d => { d.figures.keeper.feedback = 'MU'; }, /一顆 PMOS/); bad(d => { d.figures.keeper.feedback = 'MZ'; }, /一顆 PMOS/); bad(d => { d.figures.keeper.gates = true; }, /一顆 PMOS/); bad(d => { d.figures.keeper.names.MZ = 'x'; }, /找不到元件 MZ/); bad(d => { d.figures.keeper.large = 1; }, /large 要寫 true/);
  },
  '即時互動：每一段導線的電流都守恆，方向和數字都對': async () => {
    const pilots = [['tg-mux2', [.5e-9, 3.04e-9, 3.06e-9, 3.1e-9, 5e-9]], ['line-coupling', [1.001e-9, 1.02e-9, 1.05e-9, 1.3e-9]], ['pseudo-nmos', [0, .5, .9, 1.8]]], seen = {};
    for (const [id, times] of pilots) for (const key of caseKeys(load(id)).length ? caseKeys(load(id)) : [undefined]) {
      const circuit = resolve(load(id), {}, key), wave = await waveform(circuit), drawing = schematicSvg(circuit, {live: true, row: 620}), list = segments(drawing, circuit), where = `${id} ${key ?? ''}`;
      assert.ok(circuit.live, where); assert.ok(list.every(item => item.terms), where + ' 有推不出來的段落'); seen[where.trim()] = {circuit, wave, drawing, list};
      for (const time of times) {
        // 每個接點：流進的導線電流＋元件送進來的電流＝0。電源軌、地和訊號入口除外，電流從那裡進出電路圖。
        const spots = new Map(), add = (net, at, value) => spots.set(net + at, (spots.get(net + at) ?? 0) + value);
        for (const item of list) { const value = currentAlong(wave, item, time); add(item.net, item.from, -value); add(item.net, item.to, value); }
        // 元件電流在這裡另外寫一次：NMOS 汲極進源極出，PMOS 源極進汲極出，電阻用歐姆定律。
        for (const {part: name, name: pin, net, at} of drawing.pins) { const part = circuit.parts.find(item => item.id === name), v = item => interpolate(wave, `v(${item})`, time), through = part.kind === 'res' ? (v(part.p) - v(part.n)) / 2000 : part.kind === 'cap' ? interpolate(wave, `i(${name})`, time) : interpolate(wave, `id(${name})`, time), sign = {nmos: {d: -1, s: 1}, pmos: {s: -1, d: 1}}[part.kind]?.[pin] ?? {p: -1, n: 1}[pin] ?? 0; add(net, at, sign * through); }
        for (const {net, at} of drawing.ports) spots.delete(net + at);
        for (const [spot, rest] of spots) assert.ok(Math.abs(rest) < 2e-7, `${where} ${time} ${spot} 差 ${rest}`);
      }
    }
    assert.deepEqual(Object.keys(seen), ['tg-mux2 d01', 'tg-mux2 d10', 'line-coupling same', 'line-coupling quiet', 'line-coupling opposite', 'pseudo-nmos']);
    const say = (name, pick, time) => { const {circuit, wave, drawing} = seen[name], item = targets(drawing, circuit).find(pick), {title, note} = reading(wave, item, time); return title + '｜' + note; }, part = id => item => item.part?.id === id, wire = (net, ...at) => item => item.net === net && [item.from, item.to].map(String).sort().join('|') === at.map(String).sort().join('|');
    // 偽 NMOS：VDD 往下流到地，兩顆都是 149 µA，和課文的 149.11 µA 同一個值；往右的輸出線沒有負載，沒有電流。
    assert.equal(say('pseudo-nmos', part('MP1'), 1.8), 'MP1｜149 µA，VDD → Y'); assert.equal(say('pseudo-nmos', part('MN1'), 1.8), 'MN1｜149 µA，Y → 地'); assert.equal(say('pseudo-nmos', part('MP1'), 0), 'MP1｜沒有電流');
    assert.equal(say('pseudo-nmos', wire('VDD', [92, 34], [92, 48]), 1.8), 'VDD　1.800 V｜這一段 149 µA，往下'); assert.equal(say('pseudo-nmos', wire('Y', [92, 132], [186, 132]), 1.8), 'Y　0.191 V｜這一段沒有電流');
    // 傳輸閘：D1＝1 時電流由 D1 流到 Y；資料對調後反過來由 Y 流回 D1。Y 高過 1.35 V 後 NMOS 截止，只剩 PMOS。
    assert.match(say('tg-mux2 d01', part('MP1'), 3.06e-9), /µA，D1 → Y$/); assert.match(say('tg-mux2 d01', part('MN1'), 3.06e-9), /µA，D1 → Y$/); assert.match(say('tg-mux2 d10', part('MN1'), 3.06e-9), /µA，Y → D1$/); assert.match(say('tg-mux2 d10', part('CY'), 3.06e-9), /µA，地 → Y$/); assert.equal(say('tg-mux2 d01', part('MN1'), 3.1e-9), 'MN1｜沒有電流');
    // 耦合：同向時 CC 幫忙充電，反向時 CC 把 Y 的電流帶走。電容電流是 C 乘上電壓變化率，這裡用波形另外算。
    for (const key of ['same', 'quiet', 'opposite']) { const {circuit, wave} = seen['line-coupling ' + key], time = 1.05e-9, step = 1e-12, rate = pair => (pair(time + step) - pair(time - step)) / (2 * step), v = net => at => interpolate(wave, `v(${net})`, at); for (const [id, farads, pair] of [['CG', 20e-15, v('Y')], ['CC', 10e-15, at => v('Y')(at) - v('N')(at)]]) { const want = farads * rate(pair), got = currentIn(wave, id, time); assert.ok(Math.abs(got - want) < 1e-6 && Math.abs(want) > 1e-5, `${key} ${id} ${got} ${want}`); } assert.equal(circuit.live.at, 1.02e-9); }
    assert.deepEqual([0, 4e-8, 1.234e-6, 99.94e-6, 99.96e-6, 149.11e-6, -6.2e-3].map(amps), ['0 µA', '0 µA', '1.2 µA', '99.9 µA', '100 µA', '149 µA', '6.20 mA']);
    // 多存電容電流不能改變計算：拿掉 live 後，同一條線逐位元相同，而且網表不多要東西。
    for (const [id, key] of [['tg-mux2', 'd01'], ['line-coupling', 'same']]) { const plain = await waveform(resolve(change(d => { delete d.live; }, load(id)), {}, key)), {wave} = seen[`${id} ${key}`]; assert.deepEqual(plain.t, wave.t); for (const name of Object.keys(plain.values)) assert.deepEqual(plain.values[name], wave.values[name], name); assert.doesNotMatch(plain.deck, /\[i\]/); assert.match(wave.deck, /\[i\]/); }
    // 分不出來的就不報：一圈的線，或同一條線有兩個出口。
    const corner = {part: 'M', name: 'd', net: 'N', at: [0, 0]}, lone = {parts: [{id: 'M', kind: 'nmos'}]}, grid = points => ({wires: [{net: 'N', points}], pins: [corner], ports: []});
    { const ring = {...grid([[0, 0], [9, 0], [9, 9], [0, 9], [0, 0]]), ports: [{net: 'N', at: [-9, 0]}]}; ring.wires.push({net: 'N', points: [[-9, 0], [0, 0]]}); const list = segments(ring, lone), tail = list.filter(item => item.from[0] < 0 || item.to[0] < 0); assert.equal(list.length, 5); assert.deepEqual(tail.map(item => item.terms), [[{part: 'M', sign: 1}]]); assert.ok(list.filter(item => !tail.includes(item)).every(item => item.terms === null)); } assert.ok(segments({...grid([[-9, 0], [0, 0], [9, 0]]), ports: [{net: 'N', at: [-9, 0]}, {net: 'N', at: [9, 0]}]}, lone).every(item => item.terms === null));
    // 只有這三課打開；寫錯時刻會被擋下。
    assert.deepEqual(readdirSync(new URL('../../site/courses/labs/elab/defs/', import.meta.url)).filter(name => load(name.slice(0, -5)).live).sort(), ['line-coupling.json', 'pseudo-nmos.json', 'tg-mux2.json']);
    assert.throws(() => resolve(change(d => { d.live = {at: '9n'}; }, load('tg-mux2')), {}, 'd01'), /live 的 at/); assert.throws(() => resolve(change(d => { d.live = {at: 2}; }, load('pseudo-nmos'))), /live at 的電壓/); assert.throws(() => resolve(change(d => { d.live = {at: 1, fast: true}; }, load('pseudo-nmos'))), /live/);
  },
  '有無底部開關：接線、電流列和課文一致，溫度照舊實驗': async () => {
    const footed = load('footed'), {compare, glitch} = footed.figures, circuit = resolve(footed), page = readFileSync(new URL('../../site/digital-integrated-circuits/dynamic-charge-sharing/index.html', import.meta.url), 'utf8'), plainText = page.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, '');
    // 舊網表沒有寫溫度，引擎用 27 °C；改成 25 °C 電流會變 194 µA，和課文不符。
    assert.match(toDeck(circuit), /^\.temp 27$/m); assert.match(toDeck(resolve(inverter)), /^\.temp 25$/m); assert.match(circuit.process.label, /27 °C/);
    const wave = await transient(circuit), got = name => measure(wave, name).text; assert.deepEqual(['y1', 'y2', 'i1', 'i2'].map(got), ['1.800', '0.154', '0', '193']); assert.equal(measure(await transient(resolve(change(d => { d.use = 'teach-180@1'; }, footed))), 'i2').text, '194');
    assert.match(plainText, /左、右輸出約為 1\.800 V 和 0\.154 V，對應供電電流約 0 和 193 µA/);
    // 不靠引擎：PMOS 飽和、NMOS 在線性區，兩邊電流相等時的 Y2。
    { const up = y => .5 * 55e-6 * .65 / .18 * 1.35 ** 2 * (1 + .04 * (1.8 - y)), down = y => 110e-6 * 1.6 / .18 * (1.35 * y - y * y / 2) * (1 + .04 * y); let lo = 0, hi = .45; for (let i = 0; i < 60; i++) { const y = (lo + hi) / 2; down(y) < up(y) ? lo = y : hi = y; } assert.ok(Math.abs(lo - measure(wave, 'y2').value) < .001); assert.ok(Math.abs(up(lo) * 1e6 - measure(wave, 'i2').value) < 1); }
    // 無底部開關那側，上下兩顆的電流相同：真的是從 VDD 直通到地。
    const id = part => interpolate(wave, `id(${part})`, 2e-9); assert.ok(Math.abs(Math.abs(id('MP2')) - id('MN2')) < 1e-8); assert.ok(Math.abs(id('MF1')) < 1e-9);
    // 接線圖：左右並排，只差 MF1；每個接腳都接對，320 px 字不小於 10 px。
    const {svg} = schematicSvg(circuit, {...compare, row: 360, live: true}), wires = [...svg.matchAll(/<path d="M([^"]+)"[^>]*?data-net="([^"]+)"/g)].map(([, d, net]) => ({net, points: d.split('L').map(point => point.split(' ').map(Number))})), within = ([x, y], {points}) => points.slice(1).some(([bx, by], i) => { const [ax, ay] = points[i]; return x >= Math.min(ax, bx) - .01 && x <= Math.max(ax, bx) + .01 && y >= Math.min(ay, by) - .01 && y <= Math.max(ay, by) + .01; });
    const pinAt = name => /cx="(\S+?)" cy="(\S+?)"/.exec(svg.slice(svg.indexOf(`data-pin="${name}"`))).slice(1).map(Number);
    for (const part of circuit.parts) for (const pin of part.kind === 'cap' ? ['p', 'n'] : ['d', 'g', 's']) assert.deepEqual([...new Set(wires.filter(wire => within(pinAt(`${part.id}.${pin}`), wire)).map(wire => wire.net))], [part[pin]], `${part.id}.${pin}`);
    assert.equal(pinAt('MP1.g')[1], pinAt('MP2.g')[1]); assert.ok(pinAt('MP2.g')[0] - pinAt('MP1.g')[0] > 150); assert.ok(pinAt('MF1.g')[0] < pinAt('MP2.g')[0]); const width = Number(/viewBox="0 0 (\S+)/.exec(svg)[1]); assert.ok(14 * 288 / width >= 10, String(width));
    const word = text => Number(new RegExp(`<text x="(\\S+?)"[^>]*>${text}<`).exec(svg)[1]); assert.ok(word('有底部開關') < word('無底部開關') && word('Y有') < word('Y無')); assert.equal(svg.match(/>φ</g).length, 3); assert.equal(svg.match(/>A</g).length, 2); assert.doesNotMatch(svg, />(CLK|Y1|Y2)</);
    // 波形圖：六列由上到下，電流刻度 0 和 200 µA，取樣點的高度等於課文的讀值。
    const drawing = waveSvg([wave], {...glitch, shown: 480}).svg, lanes = ['φ', 'A', 'Y有', 'Y無', 'I有', 'I無'].map(name => Number(new RegExp(`<text x="4" y="(\\S+?)"[^>]*>${name}<`).exec(drawing)[1])); assert.deepEqual([...lanes].sort((a, b) => a - b), lanes); assert.equal(drawing.match(/>200</g).length, 2); assert.match(drawing, />電壓（V）、電流（µA）</); assert.match(drawing, />2 ns</); assert.doesNotMatch(drawing, /data-trace="[^"]+"[^>]*stroke-dasharray|stroke-dasharray="[^"]*"[^>]*data-trace/);
    const scale = top => { const levels = [...drawing.matchAll(/<text x="\S+?" y="(\S+?)"[^>]*text-anchor="end"[^>]*>(0|200|0\.0|1\.8)</g)].map(match => [Number(match[1]) - 4, Number(match[2])]); return levels.slice(top * 2, top * 2 + 2); }, spots = [...drawing.matchAll(/<circle cx="\S+?" cy="(\S+?)" r="4\.4"/g)].map(match => Number(match[1])); assert.equal(spots.length, 4);
    { const tall = [0, 1, 2, 3, 4, 5].map(row => { const [[low], [high]] = scale(row); return Math.abs(low - high); }); assert.ok(Math.max(...tall) - Math.min(...tall) < .1 && tall[0] > 20, tall.join()); } // 六列一樣高，電流列不會被壓扁
    for (const [index, want] of [1.8, .154, 0, 193].entries()) { const [[y0, v0], [y1, v1]] = scale(index + 2), value = v0 + (v1 - v0) * (spots[index] - y0) / (y1 - y0); assert.ok(Math.abs(value - want) < (index > 1 ? 1 : .01), `${index} ${value}`); }
    const bad = (work, message) => assert.throws(() => resolve(change(work, footed)), message);
    bad(d => { delete d.figures.glitch.rows; }, /rows 要寫 true/); bad(d => { d.figures.glitch.labels.ZZ = 'x'; }, /找不到 ZZ/); bad(d => { d.figures.compare.heads.ZZ = 'x'; }, /找不到網路 ZZ/); bad(d => { d.use = 'teach-180-30c@1'; }, /沒有名為/);
  },
  '取樣線標在對的時刻，分列的訊號不互相蓋住': async () => {
    const single = load('pass-gate'), mux = load('tg-mux2'), marks = svg => [...svg.matchAll(/<circle cx="(\S+?)" cy="(\S+?)" r="4\.4" fill="(\S+?)"/g)].map(match => [Number(match[1]), Number(match[2]), match[3]]), at = svg => Number(/<path d="M(\S+) [^>]*data-at=/.exec(svg)[1]);
    const wave = await transient(resolve(single)), svg = waveSvg([wave], single.figures.wave).svg, axis = ticks(svg), volts = y => (axis['0.0'] - y) / (axis['0.0'] - axis['1.8']) * 1.8, x = 40 + 308 * 3 / 7;
    assert.ok(Math.abs(at(svg) - x) < .01); assert.deepEqual(marks(svg).map(mark => [Math.abs(mark[0] - x) < .01, mark[2]]), [[true, '#b4540a'], [true, '#1c7a5c']]);
    for (const [index, name] of ['n3', 't3'].entries()) assert.ok(Math.abs(volts(marks(svg)[index][1]) - measure(wave, name).value) < .002); assert.match(svg, />3 ns</);
    const dashed = trace => new RegExp(`stroke-dasharray="[^"]+" data-trace="v\\(${trace}\\)"`).test(svg); assert.deepEqual(['D', 'YN', 'YT'].map(dashed), [true, false, false]); // 圖說：只有輸入是灰色虛線
    const rows = waveSvg([await transient(resolve(mux))], mux.figures.wave).svg, spans = ['D0', 'D1', 'S', 'Y'].map(net => { const ys = drawn(rows, `v(${net})`)[0].map(point => point[1]); return [Math.min(...ys), Math.max(...ys)]; });
    spans.slice(1).forEach(([low], i) => assert.ok(low > spans[i][1] + 5, JSON.stringify(spans))); assert.equal(marks(rows).length, 1); for (const net of ['D0', 'D1', 'S', 'Y']) assert.match(rows, new RegExp(`>${net}<`));
    for (const work of [def => { def.figures.wave.at = ['8n']; }, def => { def.figures.wave.rows = 1; }, def => { def.figures.wave.colors['v(D)'] = 'pink'; }, def => { def.figures.circuit.labels = {NOPE: 'x'}; }]) assert.throws(() => resolve(change(work, single)));
  },
  '漏接或接錯會被測項抓到': async () => {
    const coupling = load('line-coupling'), sizing = load('branch-sizing'), verdict = async (def, key, work = () => {}) => { const copy = structuredClone(def); work(copy); return (await runTests(copy.tests.filter(test => test.case === key), at => resolve(copy, at, key))).every(item => item.pass); };
    for (const key of caseKeys(coupling)) assert.equal(await verdict(coupling, key), true, key); for (const key of caseKeys(sizing)) assert.equal(await verdict(sizing, key), true, key);
    assert.equal(await verdict(coupling, 'opposite', def => def.parts.splice(2, 1)), false); assert.equal(await verdict(coupling, 'opposite', def => { def.parts[2].n = '0'; }), false); assert.equal(await verdict(coupling, 'opposite', def => { delete def.cases.opposite.stimuli; }), false);
    assert.equal(await verdict(sizing, 'equal', def => { delete def.cases.equal.parts; }), false);
    const single = load('pass-gate'), mux = load('tg-mux2'), all = async (def, key, work = () => {}) => { const copy = structuredClone(def); work(copy); return (await runTests(flatten(copy, key).tests, at => resolve(copy, at, key))).every(item => item.pass); }, part = (def, id) => def.parts.find(item => item.id === id);
    assert.equal(await all(single), true); for (const key of caseKeys(mux)) assert.equal(await all(mux, key), true, key);
    assert.equal(await all(single, undefined, def => { part(def, 'MP2').g = 'VDD'; }), false); assert.equal(await all(single, undefined, def => { part(def, 'MN1').kind = 'pmos'; part(def, 'MN1').g = '0'; part(def, 'MN1').b = 'VDD'; }), false);
    // 鎖存器：模型沒有漏電，剪掉回授後「保持」仍會過；「X 有漏電」才抓得到。兩個結果都記下來，免得以為前一項就夠。
    const store = load('tg-latch'), cut = def => { part(def, 'MNFB').g = '0'; part(def, 'MPFB').g = 'VDD'; }; for (const key of caseKeys(store)) assert.equal(await all(store, key), true, key);
    assert.equal(await all(store, 'hold', cut), true); assert.equal(await all(store, 'leak', cut), false);
    const dry = structuredClone(store); cut(dry); assert.ok(Math.abs(measure(await transient(resolve(dry, {}, 'leak')), 'x28').value - .47) < .02); // 測項理由裡寫的 0.47 V
    for (const [why, work] of Object.entries({'輸入閘控制接反': def => { part(def, 'MNIN').g = 'ENB'; part(def, 'MPIN').g = 'EN'; }, '回授只繞一級': def => { part(def, 'MNFB').d = part(def, 'MPFB').d = 'XB'; }, 'Q 接在 X 後面': def => { part(def, 'MP3').g = part(def, 'MN3').g = 'X'; }})) assert.equal(await all(store, 'hold', work), false, why);
    for (const id of ['nor2', 'aoi21', 'oai21', 'aoi22', 'oai31']) { // 串並聯接錯一處，真值表就不過
      const gate = load(id); for (const key of caseKeys(gate)) assert.equal(await all(gate, key), true, id + key);
      for (const [name, work] of Object.entries({'少一顆 PMOS': def => { def.parts = def.parts.filter(item => item.id !== 'MP2'); }, '少一顆 NMOS': def => { def.parts = def.parts.filter(item => item.id !== 'MN2'); }, '閘極接錯': def => { part(def, 'MN2').g = 'A'; }, '並聯改到別的節點': def => { part(def, 'MN1').s = part(def, 'MN1').s === '0' ? 'PX' : '0'; }})) assert.equal(await all(gate, caseKeys(gate)[0], work), false, id + name);
    }
    for (const key of caseKeys(mux)) { assert.equal(await all(mux, key, def => { part(def, 'MN1').g = 'SB'; part(def, 'MP1').g = 'S'; }), false); assert.equal(await all(mux, key, def => { part(def, 'MP0').g = 'SB'; }), false, key); assert.equal(await all(mux, key, def => { part(def, 'MN1').s = part(def, 'MP1').s = 'D0'; }), false); }
  },
  '電荷分享其餘四個圖位：接線、尺寸、回授和波形都照定義': async () => {
    const weak = load('weak-pullup'), sizing = load('footed-sizing'), split = load('split-keeper'), page = readFileSync(new URL('../../site/digital-integrated-circuits/dynamic-charge-sharing/index.html', import.meta.url), 'utf8');
    const within = ([x, y], {points}) => points.slice(1).some(([bx, by], i) => { const [ax, ay] = points[i]; return x >= Math.min(ax, bx) - .01 && x <= Math.max(ax, bx) + .01 && y >= Math.min(ay, by) - .01 && y <= Math.max(ay, by) + .01; });
    // 畫一張圖，逐個接腳核對接到哪條線，再看圖上該有和不該有的字。回傳圖和量寬度、找字用的工具。
    const look = (def, name, key) => {
      const circuit = resolve(def, {}, key), figure = def.figures[name], drawing = schematicSvg(circuit, {...figure, row: 360, live: true}), {svg} = drawing, wires = [...svg.matchAll(/<path d="M([^"]+)"[^>]*?data-net="([^"]+)"/g)].map(([, d, net]) => ({net, points: d.split('L').map(point => point.split(' ').map(Number))}));
      const at = pin => { const from = svg.indexOf(`data-pin="${pin}"`); assert.ok(from > 0, pin); return /cx="(\S+?)" cy="(\S+?)"/.exec(svg.slice(from)).slice(1).map(Number); };
      // 同名的線要全部連成一片，才算真的接起來；閘極和輸出靠線名相認的除外。
      const shown = new Set([...svg.matchAll(/data-pin="([^".]+)\./g)].map(match => match[1])), parts = circuit.parts.filter(part => shown.has(part.id));
      for (const part of parts) for (const pin of part.kind === 'cap' ? ['p', 'n'] : ['d', 'g', 's']) assert.deepEqual([...new Set(wires.filter(wire => within(at(`${part.id}.${pin}`), wire)).map(wire => wire.net))], [part[pin]], `${name} ${part.id}.${pin}`);
      const width = Number(/viewBox="0 0 (\S+)/.exec(svg)[1]), texts = [...svg.matchAll(/<text x="(\S+?)" y="(\S+?)"[^>]*>([^<]+)</g)].map(match => ({x: Number(match[1]), y: Number(match[2]), text: match[3]}));
      // 元件旁邊的尺寸：在名稱正下方 16 到 31 單位內、同一個 x。
      const sizes = id => { const own = texts.find(item => item.text === (figure.names?.[id] ?? id)); return texts.filter(item => item.x === own.x && item.y > own.y && item.y <= own.y + 32).map(item => item.text); };
      return {...drawing, circuit, width, texts: texts.map(item => item.text), at, sizes, parts: parts.map(part => part.id), wires};
    };
    // 弱上拉：閘極接地、從 VDD 接到 Out，長度 3 µm 要寫出來；其他顆都是最短，不寫。
    { const {svg, sizes, width, texts, at, circuit} = look(weak, 'wiring'); assert.deepEqual(sizes('MWEAK'), ['W 0.25 µm', 'L 3 µm']); assert.deepEqual(sizes('MPRE'), ['1 µm']); assert.equal(svg.match(/>L /g).length, 1); assert.ok(14 * 288 / width >= 10, String(width)); assert.ok(at('MPRE.g')[0] < at('MWEAK.g')[0]); assert.deepEqual(['COUT', '15 fF', 'CX', '10 fF', 'Out', 'φ'].filter(item => !texts.includes(item)), []); assert.doesNotMatch(svg, />CLK</);
      assert.match(schematicSvg(resolve(weak, {LW: 1.5}), {...weak.figures.wiring, row: 360}).svg, />L 1\.5 µm</);
      const wave = await transient(circuit), y = measure(wave, 'y74').value; assert.ok(y > 1.8 * 15 / 25 && y < 1.2, y); // 只靠兩個電容分電荷是 1.08 V
      // 7.4 到 8.8 ns 補進的電荷，等於弱上拉在這段時間的電流累積：不靠引擎的電壓，改用電流積分核對。
      const held = time => 15e-15 * interpolate(wave, 'v(Out)', time) + 10e-15 * interpolate(wave, 'v(X)', time); let sum = 0; for (let i = 0; i < 1400; i++) sum += Math.abs(interpolate(wave, 'id(MWEAK)', 7.4e-9 + (i + .5) * 1e-12)) * 1e-12; assert.ok(Math.abs(sum / (held(8.8e-9) - held(7.4e-9)) - 1) < .03, String(sum / (held(8.8e-9) - held(7.4e-9)))); assert.ok(page.includes(`7.4 ns 約 ${measure(wave, 'y74').text} V`)); }
    // 三種動態閘：圖上的寬度、最弱路徑和課文的表一致；輸出電容不是這張圖要比的，不畫。
    { const units = {inv: {neq: 2, g: '2/3', p: '1＋2 → 3/3'}, nand: {neq: 3, g: '3/3', p: '1＋3 → 4/3'}, nor: {neq: 2, g: '2/3', p: '1＋2＋2 → 5/3'}}, rows = [...page.slice(page.indexOf('最弱下拉路徑與估算值')).matchAll(/<tr><td>([^<]+)<\/td><td>([^<]+)<\/td><td>([^<]+)<\/td><\/tr>/g)].slice(0, 3).map(match => match.slice(1));
      for (const [index, [key, {neq, g, p}]] of Object.entries(units).entries()) {
        const {parts, sizes, texts, circuit, stages, width} = look(sizing, key, key), nmos = circuit.parts.filter(part => part.kind === 'nmos'); assert.deepEqual(sizes('MP'), ['P：1']); for (const part of nmos) assert.deepEqual(sizes(part.id), ['N：' + neq]); assert.ok(!parts.includes('CY') && !texts.includes('CY')); assert.equal(texts[0], sizing.figures[key].title); assert.equal(stages.length, 1);
        const worst = tree => tree.part ? .5 / parseFloat(tree.part.spice.w) : tree.series ? tree.series.map(worst).reduce((a, b) => a + b) : Math.max(...tree.parallel.map(worst)); assert.ok(Math.abs(worst(stages[0].pull.n) - 1) < 1e-9, key); const touch = circuit.parts.filter(part => part.kind.endsWith('mos') && part.d === 'Y').map(part => parseFloat(part.spice.w) / .5);
        assert.deepEqual(rows[index].slice(1), [g, p]); assert.equal(`${touch.join('＋')} → ${touch.reduce((a, b) => a + b)}/3`, p); assert.ok(14 * (key === 'nor' ? 288 : 138) / width >= 10, `${key} ${width}`);
      }
      // 換成絕對寬度時照常畫電容。
      assert.match(schematicSvg(resolve(sizing, {}, 'nor'), {...sizing.figures.nor, widthUnit: undefined, row: 360}).svg, />CY</); }
    // keeper：每張只畫自己那一組；綠線從 Y 接回 Mkeep 的閘極；串聯那組由上到下是限流、K、Mkeep。
    { const one = look(split, 'single'), two = look(split, 'series'); assert.deepEqual(one.parts.sort(), ['CXA', 'CYA', 'MDA', 'MFA', 'MINA', 'MIPA', 'MKA', 'MPA']); assert.deepEqual(two.parts.sort(), ['CXB', 'CYB', 'MDB', 'MFB', 'MINB', 'MIPB', 'MKB', 'MLB', 'MPB']);
      assert.deepEqual(one.sizes('MKA'), ['W 0.5 µm', 'L 1.8 µm']); assert.deepEqual(two.sizes('MLB'), ['W 0.5 µm', 'L 1.62 µm']); assert.deepEqual(two.sizes('MKB'), ['W 0.5 µm', 'L 0.18 µm']); assert.ok(two.at('MLB.d')[1] < two.at('MKB.s')[1] && two.at('MLB.d')[0] === two.at('MKB.s')[0]);
      for (const [{svg, width, wires, at, texts}, keeper, out, title] of [[one, 'MKA', 'YA', '(a) 單顆 keeper'], [two, 'MKB', 'YB', '(b) 串聯 keeper']]) { const green = [...svg.matchAll(/<path d="M([^"]+)"[^>]*data-feedback="([^"]+)"/g)]; assert.equal(green.length, 1); assert.equal(green[0][2], keeper); const last = green[0][1].split('L').at(-1).split(' ').map(Number), [gx, gy] = at(keeper + '.g'); assert.ok(last[1] === gy && last[0] <= gx && last[0] >= gx - 14, String(last)); assert.ok(wires.some(wire => wire.net === out && within(green[0][1].split('L')[0].split(' ').map(Number), wire))); assert.ok(14 * 288 / width >= 10, String(width)); assert.equal(texts[0], title); assert.equal(texts.filter(item => item === 'K').length, keeper === 'MKB' ? 1 : 0); assert.ok(!texts.some(item => /^[XYF][AB]$/.test(item))); }
      assert.ok(two.wires.filter(wire => wire.net === '0').some(wire => within(two.at('MLB.g'), wire)));
      assert.deepEqual(feedbackLoop(two.circuit, 'MKB', {stages: analyse(two.circuit).stages.filter(stage => /B$/.test(stage.out))}).branch.map(part => part.id), ['MLB', 'MKB']);
      assert.throws(() => schematicSvg(resolve(split), {only: ['K']}), /找不到輸出是 K/); assert.throws(() => schematicSvg(resolve(split), {only: ['XA', 'YA'], feedback: 'MKB'}), /沒有和後一級接成一圈/); assert.throws(() => schematicSvg(resolve(split), {only: ['XB', 'YB'], feedback: 'MLB'}), /沒有和後一級接成一圈/); }
    // 波形：列的順序、各列實線、取樣點的高度等於讀值。
    for (const [def, names] of [[weak, ['φ', 'A', 'B', 'Out', 'X']], [split, ['φ', 'A', 'X單', 'X串', 'Y單', 'Y串', 'K']]]) {
      const wave = await transient(resolve(def)), {svg} = waveSvg([wave], {...def.figures.wave, shown: 480}), lanes = names.map(name => Number(new RegExp(`<text x="4" y="(\\S+?)"[^>]*>${name}<`).exec(svg)[1])); assert.deepEqual([...lanes].sort((a, b) => a - b), lanes); assert.doesNotMatch(svg, /data-trace="[^"]+"[^>]*stroke-dasharray|stroke-dasharray="[^"]*"[^>]*data-trace/);
      const grid = [...svg.matchAll(/<text x="\S+?" y="(\S+?)"[^>]*text-anchor="end"[^>]*>(0\.0|1\.8)</g)].map(match => Number(match[1]) - 4), dots = [...svg.matchAll(/<circle cx="\S+?" cy="(\S+?)" r="4\.4"/g)].map(match => Number(match[1])), times = def.figures.wave.at.length; assert.equal(grid.length, names.length * 2); assert.equal(dots.length, (names.length - def.figures.wave.traces.filter(trace => def.stimuli.some(item => `v(${item.p})` === trace)).length) * times);
      // 圓點先排同一時刻的每一列，再換下一個時刻；量圓點在那一列的高度，要等於那時的電壓。
      const outputs = dots.length / times; for (const [index, y] of dots.entries()) { const row = names.length - outputs + index % outputs, trace = def.figures.wave.traces[row], low = Math.max(grid[row * 2], grid[row * 2 + 1]), high = Math.min(grid[row * 2], grid[row * 2 + 1]), volt = 1.8 * (low - y) / (low - high), want = interpolate(wave, trace, Number.parseFloat(def.figures.wave.at[Math.floor(index / outputs)]) * 1e-9); assert.ok(Math.abs(volt - want) < .01, `${trace} ${volt} ${want}`); }
    }
    // 寫錯會被擋下。
    const bad = (work, message, from = split) => assert.throws(() => resolve(change(work, from)), message); bad(d => { d.figures.single.only = ['ZZ']; }, /找不到網路 ZZ/); bad(d => { d.figures.single.only = 'XA'; }, /應該是清單/); bad(d => { d.figures.single.title = 5; }, /單行文字/); bad(d => { d.figures.single = {view: 'schematic', alt: 'x', only: ['XA'], gates: true}; }, /only 不能/); bad(d => { d.figures.wave.traces.push('v(FA)', 'v(FB)'); }, /最多 8/); bad(d => { delete d.figures.wave.rows; }, /最多 6/);
    for (const [id, [from, to]] of Object.entries({'weak-pullup': [weak, 'Out'], 'split-keeper': [split, 'K']})) assert.ok(from.stimuli && resolve(from).nets.includes(to), id);
  },
  '有條件的定義也能放進網址': async () => { for (const def of [order, sharing, shifter, load('domino-cascade'), load('domino-fig928'), load('line-coupling'), load('branch-sizing'), load('tg-mux2'), load('tg-latch'), load('nor2'), load('aoi21'), load('oai21'), load('aoi22'), load('oai31'), load('pseudo-nmos'), load('footed'), load('weak-pullup'), load('footed-sizing'), load('split-keeper')]) for (const key of def.cases ? caseKeys(def) : [undefined]) { const {figures, ...flat} = flatten(def, key), code = await encode(flat); assert.ok(code.length < 1900, `${def.id} ${key} ${code.length}`); assert.deepEqual(await decode(code), flat); } },
  '課文少了任何一個圖、數字或連結都會被擋下': () => {
    const site = new URL('../../site/', import.meta.url), figure = /<figure\b[^>]*\bdata-elab="[^"]+"[^>]*>.*?<\/figure>/gs, value = /<span\b[^>]*\bdata-elab-value="[^"]+"[^>]*>([^<]*)<\/span>/g, link = /<a\b[^>]*\/elab\/\?[^>]*>[^<]*<\/a>/g;
    const pages = Object.keys(expected); assert.equal(pages.length, 12); let removed = 0;
    for (const page of pages) {
      const html = readFileSync(new URL(page, site), 'utf8'), wanted = expected[page], fails = (text, message) => assert.match(compareBindings(page, text).join('；'), message, page);
      assert.deepEqual(compareBindings(page, html), []);
      // 保留連結，圖和數字全部刪掉；數字留著字、只拿掉標記也一樣。
      const stripped = html.replace(figure, '').replace(value, '$1'); assert.deepEqual(bindingsOf(stripped).links, wanted.links);
      fails(stripped, new RegExp(`少了 ${wanted.figures.length} 個圖` + (wanted.values.length ? `.*少了 ${wanted.values.length} 個數字` : '')));
      fails(html.replace(figure, ''), /少了 \d+ 個圖/); if (wanted.values.length) fails(html.replace(value, '$1'), /少了 \d+ 個數字/); if (wanted.links.length) fails(html.replace(link, ''), /少了 \d+ 個平台連結/);
      // 一次只拿掉一個。
      for (const [pattern, name] of [[figure, '圖'], [value, '數字'], [link, '平台連結']]) for (const match of html.matchAll(pattern)) {
        fails(html.slice(0, match.index) + html.slice(match.index + match[0].length), new RegExp(`少了 \\d 個${name}`)); removed++;
      }
      const [first] = html.match(figure), [number] = html.match(value) ?? [];
      fails(html.replace(first, `<!-- ${first.replace(/<!--.*?-->/g, '')} -->`), /少了 1 個圖/); fails(html.replace(first, first + first), /多了 1 個圖/);
      if (number) fails(html.replace(number, number.replace(/>([^<]*)</, '><b>$1</b><')), /少了 1 個數字/); if (number) fails(html.replace(number, number.replace('data-elab-value="', 'data-elab-value="x')), /少了 1 個數字.*多了 1 個數字/);
    }
    assert.equal(removed, 42 + 68 + 23); assert.match(compareBindings('new/index.html', '').join(), /沒有這一頁/);
  },
  '減點後的折線不離開原本的波形，垂直突波也留著': async () => {
    for (const [def, key, trace, window] of [[sharing, 'hold-keeper', 'v(D)', ['0n', '6n']], [load('domino-cascade'), 'direct', 'v(D2)', ['0n', '6n']], [coupled(1.8, 0), undefined, 'v(Y)', ['0.95n', '1.3n']]]) {
      const wave = await transient(resolve(def, {}, key)), from = Number(window[0].slice(0, -1)) * 1e-9, to = Number(window[1].slice(0, -1)) * 1e-9;
      const points = wave.t.map((t, i) => [(t - from) / (to - from) * 308, wave.values[trace][i] * 90]).filter(([x]) => x >= 0 && x <= 308), kept = thin(points);
      assert.ok(points.length > 500 && kept.length < points.length / 5, `${def.id} ${points.length} → ${kept.length}`); assert.ok(astray(points, kept) <= .0501, `${def.id} ${astray(points, kept)}`);
      assert.ok(astray(points, thin(points, .5)) > .06); // 放寬到 0.5 就會被這個核對抓到
    }
    // 起點和終點幾乎同一個時刻，中間衝出去又回來。
    const spike = [[0, 0], [.005, 60], [.01, 10], [50, 10]]; assert.deepEqual(thin(spike), spike); assert.deepEqual(thin([[0, 0], [1, 1], [2, 2]]), [[0, 0], [2, 2]]); assert.deepEqual(thin([[0, 0], [0, 0]]), [[0, 0], [0, 0]]);
  },
  '電壓低於 0 V 或高過電源時，軸會延伸，不截平': async () => {
    const draw = async def => { const wave = await transient(resolve(def)); return {wave, svg: waveSvg([wave], {traces: ['v(Y)'], window: ['0.95n', '1.3n']}).svg}; }, plain = await transient(resolve(inverter));
    for (const [from, to, sign, name, edge] of [[1.8, 0, -1, '−0.5', 0], [0, 1.8, 1, '2.3', 1.8]]) {
      const {wave, svg} = await draw(coupled(from, to)), at = ticks(svg), [points] = drawn(svg, 'v(Y)'), volts = y => (at['0.0'] - y) / (at['0.0'] - at['1.8']) * 1.8;
      const peak = wave.values['v(Y)'].reduce((a, b) => sign < 0 ? Math.min(a, b) : Math.max(a, b)), shown = points.map(point => volts(point[1])).reduce((a, b) => sign < 0 ? Math.min(a, b) : Math.max(a, b));
      assert.ok(Math.abs(peak - edge) > .5, String(peak)); assert.ok(Math.abs(peak - shown) < .005, `${peak} 畫成 ${shown}`); assert.ok(Math.abs(volts(at[name]) - Number(name.replace('−', '-'))) < .01, Object.keys(at).join());
      assert.ok(points.every(([, y]) => y >= 34 && y <= 216));
    }
    // 沒有超出的波形，刻度位置和以前一樣。
    assert.deepEqual(ticks(waveSvg([plain], {traces: ['v(A)', 'v(Y)'], window: ['0n', '7n']}).svg), {'0.0': 206.9, '0.9': 125, '1.8': 43.1});
  },
  '課文波形圖寬 480、刻度字 16 px': () => {
    let count = 0;
    for (const page of Object.keys(expected)) for (const [, svg] of readFileSync(new URL('../../site/' + page, import.meta.url), 'utf8').matchAll(/<!-- elab:start -->(<svg.*?<\/svg>)<!-- elab:end -->/gs)) {
      if (!svg.includes('data-trace')) continue;
      const [, width, height, shown, tall] = /viewBox="0 0 (\S+) (\S+)" width="(\S+)" height="(\S+)"/.exec(svg).map(Number), small = Math.min(...[...svg.matchAll(/font-size="(\d+)"/g)].map(match => Number(match[1])));
      assert.equal(shown, 480, page); assert.equal(small * shown / width, 16); assert.ok(Math.abs(tall / height - shown / width) < .001); assert.match(svg, /max-width:100%/); count++;
    }
    assert.equal(count, 21);
  },
  '換成平台圖後留著舊圖會被擋下，還沒對應的圖位會列出來': () => {
    const platform = '<!-- elab:start --><svg></svg><!-- elab:end -->', figure = (attr, inner) => `<figure ${attr}>${inner}<figcaption>圖說</figcaption></figure>`, bound = inner => figure('data-elab="x#y"', inner), caught = (html, why) => assert.match(leftovers(html).join(), /x#y.*舊圖/, why), clean = html => assert.deepEqual(leftovers(html), []);
    for (const old of ['<img src="a.svg">', '<IMG SRC="a.svg">', '<Img\nsrc=a.svg>', '<svg></svg>', '<SVG viewBox="0 0 1 1"></SVG>', '<picture><source><img></picture>', '<a href="x"><img src="a.svg"></a>', '<img alt="a > b" src="a.svg">', '<object data="a.svg"></object>']) {
      caught(bound(platform + old), old); caught(bound(old + platform), old);
      // 舊圖在裡面那層、外面那層，或隔壁那個 figure，都會和平台圖一起出現。
      caught(bound(platform + figure('', old)), '內層 ' + old); caught(bound(figure('', old) + platform), '內層在前 ' + old); caught(figure('', old + bound(platform)), '外層 ' + old); caught(figure('', bound(platform) + old), '外層在後 ' + old);
      caught(figure('', bound(platform) + figure('', figure('', old))), '隔壁兩層 ' + old); caught(bound(platform + old).replaceAll('figure', 'FIGURE'), '大寫 figure ' + old);
      clean(bound(platform + `<!-- ${old} -->`)); clean(figure('', old)); clean(figure('', old) + bound(platform) + figure('', old)); // 註解掉的、沒有平台圖的、前後各自獨立的都不算
    }
    clean(figure('', bound(platform) + bound(platform))); clean(bound(platform) + '<img src="a.svg">'); clean(bound(platform + '<p title="<img>">字</p>'));
    assert.deepEqual(waiting(figure('data-platform-figure="三條曲線"', '<img>') + `<FIGURE DATA-PLATFORM-FIGURE='大寫'></FIGURE>` + figure('data-platform-figure="外層"', figure('data-platform-figure="內層 a > b"', '')) + figure('data-platform-figure="已換" data-elab="x#y"', platform) + `<!-- ${figure('data-platform-figure="註解"', '')} -->`), ['三條曲線', '大寫', '外層', '內層 a > b']);
  },
  '文字放進圖面前會跳脫': () => { const svg = schematicSvg(resolve(inverter), {alt: '"><script>'}).svg; assert.ok(!svg.includes('<script>')); },
};
let failed = 0;
for (const [name, check] of Object.entries(checks)) try { await check(); console.log('通過 ' + name); } catch (error) { failed++; console.log(`失敗 ${name}\n  ${error.message}`); }
console.log(`${Object.keys(checks).length - failed}／${Object.keys(checks).length} 通過`);
process.exit(failed ? 1 : 0);
