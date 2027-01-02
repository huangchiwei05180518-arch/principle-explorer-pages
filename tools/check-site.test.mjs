// 發佈前檢查的負控：node tools/check-site.test.mjs
// 子程序中途被終止時 status 是 null，check-site 必須擋下，不能當成通過。
// 小節錨點與連結不論用雙引號、單引號或不加引號，都要檢查得到。
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {headings, tags} from './html-tags.mjs';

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
  ['引號內的 > 不截斷標籤', '/check-site.mjs', append(`<img alt="a > b" src="${own}r1.png"><a title='x>y' href='#r2'>二</a><img alt="1 > 0" title='<b>' src='${own}r3.png'>`), 1,
    ['站內連結或資源不存在（2）', '/r1.png', '/r3.png', '站內錨點不存在（1）', '→ #r2']],
  ['別處寫的 id 不算錨點', '/check-site.mjs', append(`<p title='看 id="s1" 這裡' data-id="s2"><!-- <b id="s3"></b> --></p><script>const t = '<b id="s4">';</script><textarea><b id="s5"></textarea>${[1, 2, 3, 4, 5].map(n => `<a href="#s${n}">看</a>`).join('')}`), 1,
    ['站內錨點不存在（5）']],
  ['小節錨點照實際包住的 section', '/check-site.mjs', append(`<section id="t1"><section id="section-3"><p>內</p></section><h2>外層標題</h2></section><section id="t2"></section><h2>沒有錨點的標題</h2>`), 1,
    ['搜尋索引與頁面不符（1）', '索引漏收小節 #t1']],
  ['同樣寫法但內容正確', '/check-site.mjs', append(`<p id='u1' title="a > b">文</p><a title='x>y' href='#u1'>看</a><section id="t2"></section><h2>沒有錨點的標題</h2><!-- <a href="#none">舊連結</a> --><section id="section-3"><section><p></p></section></section>`), 0, '全部通過'],
];
await Promise.all(cases.map(async ([name, target, action, status, message]) => {
  const result = await run(target, action);
  assert.equal(result.status, status, `${name}：結束碼 ${result.status}\n${result.output}`);
  for (const line of [message].flat()) assert.ok(result.output.includes(line), `${name}：沒有「${line}」\n${result.output}`);
  assert.equal(result.output.includes('全部通過'), status === 0, name);
}));

// 讀標籤的規則本身
const h2 = html => headings(html).filter(({level}) => level === 'h2').map(({id, label}) => `${id ?? '無'}：${label}`);
for (const [html, expected] of [
  [`<section id="a"><h2>一</h2></section>`, ['a：一']],
  [`<section id="a"><h2 id='b'>一</h2><h2>二</h2></section>`, ['b：一', '無：二']],
  [`<section id="a"></section><h2>一</h2>`, ['無：一']],
  [`<section id="a"><section id="b"><h2>內</h2></section><h2>外</h2></section><h2>後</h2>`, ['b：內', 'a：外', '無：後']],
  [`<section id="a"><section><h2>內</h2></section><h2>外</h2></section>`, ['無：內', 'a：外']],
  [`<section title='id="x" >' data-id="y" ID = a><h2 class="p>q">一 <b title="</h2>">&lt;二&gt;</b></h2></section>`, ['a：一 <二>']],
  [`<!-- <section id="x"> --><section id="a"><!-- </section> --><h2>一</h2></section>`, ['a：一']],
]) assert.deepEqual(h2(html), expected, html);
const read = html => tags(html).map(({name, close, attributes}) => (close ? '/' : '') + name + [...attributes].map(([key, value]) => ` ${key}=${value}`).join(''));
for (const [html, expected] of [
  [`<a href="?x=1&amp;y=2" href='z'>1 < 2</a>`, ['a href=?x=1&y=2', '/a']],
  [`<input disabled value=a/b><br/>`, ['input disabled= value=a/b', 'br']],
  [`<img\n alt='say "hi" > now'\n src=x.png>`, [`img alt=say "hi" > now src=x.png`]],
  [`<script>"<a href='x'>"</script><!----><!--><p>`, ['script', '/script', 'p']],
]) assert.deepEqual(read(html), expected, html);
console.log(`發佈前檢查負控通過：${cases.filter(([, , , status]) => status).length} 種問題都會擋下，${cases.filter(([, , , status]) => !status).length} 種正常情況放行`);
