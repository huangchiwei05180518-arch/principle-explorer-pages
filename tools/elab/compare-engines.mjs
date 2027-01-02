// 新舊引擎逐位元比對。node tools/elab/compare-engines.mjs
// fixtures/decks.json 是 2027-01-02 從 134 個實驗入口抓到的 69 份不重複網表（預設條件）。
// dynamic-stack-sizing 與 footed-gate-sizing 要按鈕才會模擬，當時沒抓到，直接從它們的程式取 6 份。
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {control, deck as stackDeck} from '../../site/courses/labs/cmos/dynamic-stack-sizing/model.mjs';
import {deck as footedDeck} from '../../site/courses/labs/cmos/footed-gate-sizing/model.mjs';
import {startEngine} from '../../site/courses/labs/cmos/spice-core.mjs';

console.error = console.info = () => {}; // 引擎會把 ngspice 的提示印出來
export const captured = JSON.parse(readFileSync(new URL('fixtures/decks.json', import.meta.url), 'utf8'));
export const buttonOnly = [...['A', 'G', control].map(stackDeck), ...['inv', 'nand', 'nor'].map(footedDeck)];
export const decks = [...captured, ...buttonOnly];
// 數值轉成 IEEE 754 位元組再雜湊：-0、NaN 和最後一位差異都會現形。
export const digest = result => {
  const hash = createHash('sha256').update(result.dataType + '\n');
  for (const {name, type, values} of result.data) {
    hash.update(`${name} ${type} ${values.length}\n`);
    hash.update(Buffer.from(Float64Array.from(values.flatMap(value => typeof value === 'number' ? [value] : [value.real, value.img])).buffer));
  }
  return hash.digest('hex');
};
if (process.argv[1] === new URL(import.meta.url).pathname) {
  // 引擎會佔用全域的輸入函式，兩個不能同時跑，所以先跑完一輪再啟動另一個。
  const pass = async file => {
    const run = await startEngine(file), rows = [];
    for (const deck of decks) { const {result} = await run(deck); rows.push([digest(result), result.numPoints * result.numVariables]); }
    return rows;
  };
  const before = await pass('./engine.mjs'), after = await pass('./engine-slim.mjs');
  const different = decks.filter((deck, index) => before[index][0] !== after[index][0]).map(deck => deck.split('\n')[0]);
  const points = before.reduce((sum, row) => sum + row[1], 0), digests = new Set(before.map(row => row[0]));
  console.log(`${decks.length} 份網表（抓取 ${captured.length}＋按鈕實驗 ${buttonOnly.length}）、${points} 個數值、${digests.size} 種不同波形：${decks.length - different.length} 份逐位元相同`);
  if (different.length) console.log('不同：\n' + different.join('\n'));
  process.exit(different.length ? 1 : 0);
}
