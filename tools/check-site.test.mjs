// 發佈前檢查的負控：node tools/check-site.test.mjs
// 子程序中途被終止時 status 是 null，check-site 必須擋下，不能當成通過。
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
const cases = [
  ['正常', '/nothing.mjs', killed, 0, '全部通過'],
  ['搜尋索引檢查被中斷', '/index-zone-only.mjs', killed, 1, '搜尋索引與遷移區課文不符（1）\n  檢查沒有跑完：SIGKILL'],
  ['導覽檢查被中斷', '/migrated-nav.mjs', killed, 1, '遷移區導覽不是最新（1）\n  檢查沒有跑完：SIGKILL'],
  ['課文測試被中斷', '/test.mjs', killed, 1, '課文測試（'],
  ['搜尋索引檢查輸出過大', '/index-zone-only.mjs', `{ (await import('node:fs')).writeSync(1, 'x'.repeat(3_000_000)); }`, 1, '檢查沒有跑完：'],
];
await Promise.all(cases.map(async ([name, target, action, status, message]) => {
  const result = await run(target, action);
  assert.equal(result.status, status, `${name}：結束碼 ${result.status}\n${result.output}`);
  assert.ok(result.output.includes(message), `${name}：沒有「${message}」\n${result.output}`);
  assert.equal(result.output.includes('全部通過'), status === 0, name);
}));
console.log(`發佈前檢查負控通過：${cases.length - 1} 種子程序沒跑完都會擋下`);
