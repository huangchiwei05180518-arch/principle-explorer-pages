// 發佈前檢查的負控：node tools/check-site.test.mjs
// 子程序中途被終止時 status 是 null，check-site 必須擋下，不能當成通過。
// 小節錨點與連結不論用雙引號、單引號或不加引號，都要檢查得到。
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const tool = fileURLToPath(new URL('./check-site.mjs', import.meta.url));
// 讓檔名符合的子程序一啟動就終止自己；其他程序照常。
const run = (target, action) => new Promise(done => {
  const hook = `if ((process.argv[1] ?? '').replaceAll('\\\\', '/').endsWith(${JSON.stringify(target)})) ${action}`;
  const child = spawn(process.execPath, [tool], {env: {...process.env, NODE_OPTIONS: '--import data:text/javascript,' + encodeURIComponent(hook)}});
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', data => { output += data; });
  child.on('close', status => done({status, output}));
});
const killed = `process.kill(process.pid, 'SIGKILL')`;
// 只在記憶體裡改頁面內容，不動檔案
const edit = (file, change) => `{
  const {default: fs} = await import('node:fs'), {syncBuiltinESMExports} = await import('node:module'), read = fs.readFileSync;
  fs.readFileSync = (name, ...rest) => { const source = read(name, ...rest); return typeof source === 'string' && String(name).replaceAll('\\\\', '/').endsWith(${JSON.stringify(file)}) ? (${change})(source) : source; };
  syncBuiltinESMExports();
}`;
const lesson = '/site/digital-integrated-circuits/overview/index.html', own = '/principle-explorer-pages/digital-integrated-circuits/overview/';
const append = added => edit(lesson, `source => source.replace('</main>', ${JSON.stringify(added)} + '</main>')`);
const cases = [
  ['正常', '/nothing.mjs', killed, 0, '全部通過'],
  ['搜尋索引檢查被中斷', '/index-zone-only.mjs', killed, 1, '搜尋索引與遷移區課文不符（1）\n  檢查沒有跑完：SIGKILL'],
  ['導覽檢查被中斷', '/migrated-nav.mjs', killed, 1, '遷移區導覽不是最新（1）\n  檢查沒有跑完：SIGKILL'],
  ['課文測試被中斷', '/test.mjs', killed, 1, '課文測試（'],
  ['搜尋索引檢查輸出過大', '/index-zone-only.mjs', `{ (await import('node:fs')).writeSync(1, 'x'.repeat(3_000_000)); }`, 1, '檢查沒有跑完：'],
  ['全站 id 改用單引號', '/check-site.mjs', edit('.html', `source => source.replace(/ id="([^"']*)"/g, " id='$1'")`), 0, '全部通過'],
  ['漏收的小節', '/check-site.mjs', append(`<section id="p1"><h2>一</h2></section><section id='p2'><h2>二</h2></section><h2 id='p3'>三</h2><section id=p4><h2>四</h2></section><SECTION class='a>b' ID = 'p5'><H2>五</H2></SECTION>`), 1,
    '搜尋索引與頁面不符（5）\n' + [1, 2, 3, 4, 5].map(n => `  ${own} 索引漏收小節 #p${n}`).join('\n')],
  ['失效的連結', '/check-site.mjs', append(`<p data-id="q0"></p><a href="#q0">零</a><a href='#q1'>一</a><a href=#q2>二</a><a href='${own}none/'>三</a>`), 1,
    ['站內連結或資源不存在（1）', '站內錨點不存在（3）']],
];
await Promise.all(cases.map(async ([name, target, action, status, message]) => {
  const result = await run(target, action);
  assert.equal(result.status, status, `${name}：結束碼 ${result.status}\n${result.output}`);
  for (const line of [message].flat()) assert.ok(result.output.includes(line), `${name}：沒有「${line}」\n${result.output}`);
  assert.equal(result.output.includes('全部通過'), status === 0, name);
}));
console.log(`發佈前檢查負控通過：${cases.filter(([, , , status]) => status).length} 種問題都會擋下，${cases.filter(([, , , status]) => !status).length} 種正常情況放行`);
