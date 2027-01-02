// 瀏覽器實走：node tools/check-browser.mjs [nav] [home] [backup] [cmos]（不給就全跑）
// 本機以正式站的路徑前綴重建 site/，用 Chromium 模擬寬度；不是實機，也不連正式站。
import http from 'node:http';
import {createRequire} from 'node:module';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {plan} from './migrated-nav.mjs';

const {chromium} = createRequire(import.meta.url)('playwright');
const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../site'), base = '/principle-explorer-pages/';
const types = {html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', webp: 'image/webp', wasm: 'application/wasm'};
const server = http.createServer(async (request, response) => {
  try {
    const {pathname} = new URL(request.url, 'http://local');
    if (!pathname.startsWith(base)) throw new Error('outside');
    let file = path.join(site, decodeURIComponent(pathname.slice(base.length)));
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    response.writeHead(200, {'content-type': types[file.split('.').pop()] ?? 'application/octet-stream'});
    response.end(await readFile(file));
  } catch { response.writeHead(404); response.end('404'); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const root = `http://127.0.0.1:${server.address().port}${base}`, zone = root + 'migrated-courses/';
const browser = await chromium.launch(), failures = [], wanted = process.argv.slice(2);
const expect = (ok, message) => { if (!ok) failures.push(message); };
const group = (name, run) => wanted.length && !wanted.includes(name) ? null : run();
const size = width => ({viewport: {width, height: width > 500 ? 900 : 780}});
async function pool(items, count, run) {
  const queue = [...items];
  await Promise.all(Array.from({length: count}, async () => { while (queue.length) await run(queue.shift()); }));
}

async function checkNavigation() {
  const {lines, placed} = plan();
  // 每篇三寬：樣式有載入、按鍵夠大、頁面不橫溢、沒有程式或 CSP 錯誤
  await Promise.all([1280, 390, 320].map(async width => {
    const context = await browser.newContext(size(width));
    await pool(placed.keys(), 4, async slug => {
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      await page.goto(zone + slug + '/index.html');
      const seen = await page.evaluate(() => {
        const navs = document.querySelectorAll('.zone-nav');
        return {count: navs.length, display: navs[0] && getComputedStyle(navs[0]).display,
          small: [...document.querySelectorAll('.zone-nav>a')].filter(link => link.getBoundingClientRect().height < 44).length,
          wide: document.documentElement.scrollWidth - innerWidth,
          dead: [...document.querySelectorAll('.zone-nav a')].filter(link => !link.getAttribute('href')).length};
      });
      expect(seen.count === 1 && seen.display === 'grid' && !seen.small && !seen.dead, `${slug} ${width}px 導覽 ${JSON.stringify(seen)}`);
      expect(seen.wide <= 0, `${slug} ${width}px 橫溢 ${seen.wide}px`);
      expect(!errors.length, `${slug} ${width}px 錯誤 ${errors[0]}`);
      await page.close();
    });
    await context.close();
  }));
  // 每條線真的點到底再點回來；開 JS 與關 JS 各走一種寬度
  const cells = [[1280, true], [390, true], [320, true], [1280, false], [390, false], [320, false]];
  let clicks = 0;
  await pool(lines.flatMap((line, index) => cells.filter((_, cell) => line.articles.length < 10 || cell % 3 === index % 3).map(cell => [line, cell])), 6, async ([line, [width, javaScriptEnabled]]) => {
    const context = await browser.newContext({...size(width), javaScriptEnabled}), page = await context.newPage();
    const label = `${line.course}${line.part ?? ''}${line.track} ${width}px JS ${javaScriptEnabled ? 'on' : 'off'}`;
    const at = slug => expect(page.url().split('#')[0] === zone + slug + '/index.html', `${label} 應在 ${slug}，實在 ${page.url()}`);
    try {
      await page.goto(zone + line.articles[0] + '/index.html');
      expect(await page.locator('.zone-nav-prev').count() === 0, label + ' 第一篇不該有上一篇');
      for (const slug of line.articles.slice(1)) { await page.click('.zone-nav-next'); clicks++; at(slug); }
      expect(await page.locator('.zone-nav-next').count() === 0, label + ' 最後一篇不該有下一篇');
      for (const slug of line.articles.slice(0, -1).reverse()) { await page.click('.zone-nav-prev'); clicks++; at(slug); }
      if (line.after) { await page.click('a.zone-nav-side'); at(line.after); await page.locator('a.zone-nav-side', {hasText: '可另' + line.track}).click(); at(line.articles[0]); }
      await page.click('.zone-nav-up');
      expect(page.url() === zone + 'index.html#' + line.directory, label + ' 回目錄 ' + page.url());
    } catch (error) { failures.push(label + ' ' + error.message.split('\n')[0]); }
    await context.close();
  });
  console.log(`導覽：${placed.size} 篇 × 3 寬；${lines.length} 線來回共點 ${clicks} 次`);
}

async function checkHome() {
  const read = 'principle-lab-completed-v1', recent = 'principle-lab-recent-reading-v1';
  await Promise.all([1280, 390, 320].map(async width => {
    // 封鎖網站資料時，課程清單仍在
    const blocked = await browser.newContext(size(width)), page = await blocked.newPage(), errors = [];
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {get() { throw new DOMException('blocked', 'SecurityError'); }}));
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(root + 'courses/');
    const cards = await page.locator('.hub-course').count();
    expect(cards === 21, `首頁 ${width}px 封鎖儲存時課程卡 ${cards}`);
    expect(!errors.length, `首頁 ${width}px 封鎖儲存時錯誤 ${errors[0]}`);
    await page.goto(root + 'mathematics/number-theory/gcd/');
    expect(await page.locator('course-shell').count() > 0, `課文 ${width}px 封鎖儲存時沒有導覽列`);
    await blocked.close();

    const context = await browser.newContext(size(width)), home = await context.newPage(), api = [];
    context.on('request', request => { if (/\/api\/|chatgpt/.test(request.url())) api.push(request.url()); });
    await home.addInitScript(key => { if (!sessionStorage.seeded) { sessionStorage.seeded = '1'; localStorage.setItem(key, '{壞掉'); } }, read);
    await home.goto(root + 'courses/#reading-resume');
    expect(await home.evaluate(key => localStorage.getItem(key + '-damaged'), read) === '{壞掉', `首頁 ${width}px 損壞進度沒有備份`);
    expect(!(await home.locator('#reading-resume').innerText()).includes('登入'), `首頁 ${width}px 仍提到登入`);
    expect(await home.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `首頁 ${width}px 橫溢`);

    // 讀課文會記錄；清除最近閱讀後，課程頁不再顯示繼續閱讀
    const lesson = await context.newPage();
    await lesson.goto(root + 'mathematics/number-theory/gcd/');
    await lesson.waitForFunction(key => localStorage.getItem(key + '-number-theory'), recent);
    // 捲到文末會自動記為已讀
    await lesson.locator('.article-completion').scrollIntoViewIfNeeded();
    await lesson.waitForFunction(key => localStorage.getItem(key)?.includes('number-theory/gcd'), read);
    await lesson.close();
    await home.reload();
    await home.locator('[data-reading-record="recent"] [data-clear-bookmark]').click();
    expect(await home.evaluate(key => Object.keys(localStorage).filter(item => item.startsWith(key)).length, recent) === 0, `首頁 ${width}px 最近閱讀沒清乾淨`);
    await home.goto(root + 'mathematics/number-theory/');
    expect(!(await home.locator('[data-course-resume]:visible').count()), `課程頁 ${width}px 清除後仍顯示繼續閱讀`);

    await home.goto(root + 'courses/#find-topic');
    await home.locator('#find-topic input').fill('ζ函數');
    await home.locator('#find-topic ol a').first().waitFor();
    await home.waitForTimeout(20000);
    expect(!api.length, `${width}px 仍呼叫 ${api.length} 次 ${api[0]}`);
    await context.close();
    for (const slug of ['uvm/register-model/', 'algorithms/correctness/', 'courses/labs/cmos/compound-domino/']) {
      const narrow = await browser.newPage(size(width));
      await narrow.goto(root + slug);
      await narrow.waitForTimeout(800);
      const wide = await narrow.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(wide <= 0, `${slug} ${width}px 橫溢 ${wide}px`);
      await narrow.close();
    }
  }));
  console.log('首頁、進度、搜尋與三頁橫溢：1280／390／320');
}

async function checkBackup() {
  const read = 'principle-lab-completed-v1', recent = 'principle-lab-recent-reading-v1', fixed = 'principle-lab-reading-place-v1';
  const hub = root + 'courses/#reading-resume', lesson = root + 'mathematics/number-theory/gcd/';
  await Promise.all([1280, 390, 320].map(async width => {
    const context = await browser.newContext(size(width)), page = await context.newPage(), failed = [], errors = [];
    context.on('request', request => { if (/\/api\/|sign(in|out)-with|chatgpt/.test(request.url())) failed.push(request.url()); });
    context.on('response', response => { if (response.status() >= 400) failed.push(response.status() + ' ' + response.url()); });
    page.on('pageerror', error => errors.push(error.message));
    const label = `備份 ${width}px `, status = page.locator('[data-backup-status]');
    const saved = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([key]) => /completed|reading-place|recent-reading/.test(key)).sort()));
    const choose = async (name, text) => {
      await status.evaluate(node => { node.textContent = ''; });
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-backup-import]')]);
      await chooser.setFiles({name, mimeType: 'application/json', buffer: Buffer.from(text)});
      await page.waitForFunction(() => document.querySelector('[data-backup-status]').textContent);
      return status.innerText();
    };

    await page.goto(hub);
    await page.evaluate(key => localStorage.setItem(key, '[]'), read);
    await page.click('[data-backup-export]');
    expect((await status.innerText()).includes('沒有閱讀紀錄'), label + '空白時的訊息 ' + await status.innerText());

    // 真的讀一課：自動留下續讀位置，捲到文末記為已讀；再記一個固定位置
    await page.goto(lesson);
    await page.waitForFunction(key => localStorage.getItem(key + '-number-theory'), recent);
    await page.locator('.article-completion').scrollIntoViewIfNeeded();
    await page.waitForFunction(key => localStorage.getItem(key)?.includes('number-theory/gcd'), read);
    await page.evaluate(([from, to]) => localStorage.setItem(to, localStorage.getItem(from)), [recent, fixed]);
    await page.goto(hub);
    const before = await saved(), total = await page.locator('[data-completed-total]').innerText();
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-backup-export]')]);
    const text = await readFile(await download.path(), 'utf8');
    expect(/^reading-backup-\d{4}-\d\d-\d\d\.json$/.test(download.suggestedFilename()), label + '檔名 ' + download.suggestedFilename());

    for (const [name, content] of [['壞檔', text.slice(0, -30)], ['別的 JSON', '{"a":1}'], ['外站路徑', text.replaceAll('/principle-explorer-pages/', 'https://evil.example/')], ['過大', ' '.repeat(1_000_001)]]) {
      const message = await choose('bad.json', content);
      expect(message.startsWith('沒有還原') && message.includes('沒有變動'), label + name + ' 訊息 ' + message);
      expect(await saved() === before, label + name + ' 動到現有進度');
    }

    await page.evaluate(() => localStorage.clear());
    await page.reload();
    expect(await page.locator('[data-reading-record] [data-resume-bookmark]:visible').count() === 0, label + '清空後仍有續讀');
    const message = await choose('reading-backup.json', text);
    expect(message.startsWith('已還原'), label + '還原訊息 ' + message);
    // 不重新整理就要看到已讀數與兩個續讀位置
    expect(await page.locator('[data-completed-total]').innerText() === total && total.startsWith('已讀 1／'), label + '還原後 ' + await page.locator('[data-completed-total]').innerText());
    expect(await page.locator('[data-reading-record] [data-resume-bookmark]:visible').count() === 2, label + '還原後續讀位置不足');
    expect(await saved() === before, label + '還原後內容不同');
    const layout = await page.evaluate(() => ({wide: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('.home-backup button')].filter(button => !button.hidden && button.getBoundingClientRect().height < 44).length}));
    expect(layout.wide <= 0 && !layout.small, label + JSON.stringify(layout));

    // 寫入持續失敗、刪除仍成功：原有紀錄不能消失，訊息要和實際相符，還原前的紀錄要拿得到
    const newer = text.replaceAll('number-theory/gcd', 'number-theory/crt'), undo = page.locator('[data-backup-before]:visible');
    for (const [limit, changed] of [[0, false], [1, true]]) {
      await page.reload();
      await page.evaluate(limit => {
        const set = Storage.prototype.setItem; let calls = 0;
        Storage.prototype.setItem = function (key, value) { if (calls++ >= limit) throw new DOMException('full', 'QuotaExceededError'); set.call(this, key, value); };
      }, limit);
      expect(!await undo.isVisible(), label + '還原前就出現下載按鈕');
      const said = await choose('newer.json', newer), now = await saved();
      expect(JSON.parse(now).length === JSON.parse(before).length, label + `持續失敗 ${limit}：紀錄少了 ${now}`);
      expect((now !== before) === changed, label + `持續失敗 ${limit}：變動與預期不符`);
      expect(said.includes('沒有變動') === !changed && said.includes('無法改回') === changed, label + `持續失敗 ${limit} 訊息 ${said}`);
      const box = await undo.boundingBox(), wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(box?.height >= 44 && wide <= 0, label + '下載還原前紀錄的按鈕版面');
      // 再試一次還原，快照仍須是最早、沒混過的那份
      await choose('newer.json', newer);
      const [kept] = await Promise.all([page.waitForEvent('download'), undo.click()]);
      const original = JSON.parse(await readFile(await kept.path(), 'utf8')), {completed, positions} = JSON.parse(text);
      expect(kept.suggestedFilename().startsWith('reading-before-restore-') && JSON.stringify([original.completed, original.positions]) === JSON.stringify([completed, positions]), label + `持續失敗 ${limit}：快照不是還原前的紀錄`);
      if (!changed) continue;
      // 瀏覽器恢復正常後，用快照救得回續讀位置
      await page.reload();
      await choose('before.json', JSON.stringify(original));
      expect(await saved() === before, label + '快照還原後與原本不同');
    }

    // 連續還原：故障後，不論有沒有先成功復原，新的閱讀紀錄都要留得住
    for (const healed of [true, false]) {
      await page.reload();
      await page.evaluate(() => {
        const set = Storage.prototype.setItem; window.allowed = Infinity;
        Storage.prototype.setItem = function (key, value) { if (window.allowed-- <= 0) throw new DOMException('full', 'QuotaExceededError'); set.call(this, key, value); };
      });
      const allow = writes => page.evaluate(count => { window.allowed = count; }, writes);
      await allow(1); await choose('newer.json', newer); await allow(Infinity);
      if (healed) await choose('before.json', text);
      await page.evaluate(([read, recent]) => {
        localStorage.setItem(read, JSON.stringify([...JSON.parse(localStorage.getItem(read)), '/principle-explorer-pages/later']));
        localStorage.setItem(recent, JSON.stringify({path: '/principle-explorer-pages/later/#a', title: '後來讀的'}));
      }, [read, recent]);
      await allow(1); await choose('newer.json', newer); await allow(Infinity);
      const files = [];
      for (let index = 0; index < await undo.count(); index++) {
        const [kept] = await Promise.all([page.waitForEvent('download'), undo.nth(index).click()]);
        files.push(JSON.parse(await readFile(await kept.path(), 'utf8')));
      }
      const later = files.at(-1);
      expect(files.length === (healed ? 1 : 2), label + `連續還原（${healed ? '有' : '沒有'}先復原）留下 ${files.length} 份`);
      expect(later?.completed.some(href => href.endsWith('/later')) && later.positions.recent.title === '後來讀的', label + `連續還原（${healed ? '有' : '沒有'}先復原）漏掉後來讀的`);
      if (!healed) expect(JSON.stringify(files[0].positions) === JSON.stringify(JSON.parse(text).positions), label + '連續還原後最早那份不見了');
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, label + '連續還原後橫溢');
      await page.evaluate(entries => { localStorage.clear(); for (const [key, value] of entries) localStorage.setItem(key, value); }, JSON.parse(before));
      expect(await saved() === before, label + '測試沒有還原成原狀');
    }
    await page.reload();

    await page.click('[data-reading-record="recent"] [data-resume-link]');
    expect(page.url().startsWith(lesson), label + '續讀連結 ' + page.url());
    await page.goto(root + 'mathematics/number-theory/');
    expect(await page.locator('[data-course-resume]:visible').count() === 1, label + '課程頁沒有繼續閱讀');
    await page.waitForTimeout(16000);
    expect(!failed.length, label + '失敗或同步請求 ' + failed[0]);
    expect(!errors.length, label + '錯誤 ' + errors[0]);
    await context.close();

    // 關閉 JS：沒有按了沒反應的按鈕，也沒有登入連結
    const plain = await browser.newContext({...size(width), javaScriptEnabled: false}), still = await plain.newPage();
    await still.goto(hub);
    if (!await still.locator('#reading-resume').evaluate(node => node.open)) await still.click('#reading-resume > summary');
    expect(await still.locator('#reading-resume noscript').isVisible(), label + 'JS 關閉時沒有說明');
    expect(!await still.locator('[data-reading-backup]').isVisible(), label + 'JS 關閉時仍有備份按鈕');
    expect(await still.locator('a[href*="signin"],a[href*="signout"]').count() === 0, label + '仍有登入連結');
    expect(await still.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, label + 'JS 關閉時橫溢');
    await plain.close();
  }));
  console.log('備份：1280／390／320，匯出、清空、還原、四種壞檔、持續寫入失敗、連續還原、JS 關閉');
}

async function checkCmos() {
  await Promise.all([1280, 390, 320].map(async width => {
    const lab = root + 'courses/labs/cmos/', engine = /\/cmos\/engine\.mjs/;
    const context = await browser.newContext(size(width));
    const failing = await context.newPage();
    let release; const held = new Promise(done => { release = done; });
    await failing.route(engine, async route => { await held; await route.abort(); });
    await failing.goto(lab);
    const status = failing.locator('#status');
    expect(await status.isVisible() && (await status.innerText()).includes('正在載入'), `CMOS ${width}px 看不到載入中`);
    release();
    await failing.waitForFunction(() => document.getElementById('status').dataset.state === 'error');
    expect(await status.isVisible() && (await status.innerText()).includes('無法啟動'), `CMOS ${width}px 看不到失敗訊息`);
    await failing.close();

    const page = await context.newPage(), loads = [];
    page.on('request', request => { if (engine.test(request.url())) loads.push(request.url()); });
    for (const experiment of ['implant', 'guard']) {
      await page.goto(lab + '?experiment=' + experiment);
      await page.waitForTimeout(1500);
      expect(!loads.length, `CMOS ${width}px ${experiment} 仍下載引擎`);
    }
    await page.locator('#experiment').selectOption('builder');
    await page.waitForFunction(() => document.getElementById('status').dataset.state === 'done', null, {timeout: 60000});
    const before = await page.locator('#fall').innerText();
    await page.locator('#load').fill('80');
    await page.waitForFunction(old => document.getElementById('status').dataset.state === 'done' && document.getElementById('fall').textContent !== old, before, {timeout: 30000});
    const after = await page.locator('#fall').innerText();
    expect(parseFloat(after) > parseFloat(before), `CMOS ${width}px 負載加大後延遲 ${before} → ${after}`);
    expect(loads.length === 1, `CMOS ${width}px 引擎下載 ${loads.length} 次`);
    console.log(`CMOS ${width}px：20 → 80 fF，下降延遲 ${before} → ${after}`);
    await context.close();
  }));
}

await Promise.all([group('nav', checkNavigation), group('home', checkHome), group('backup', checkBackup), group('cmos', checkCmos)]);
await browser.close();
server.close();
if (failures.length) { console.error(`\n未通過 ${failures.length} 項：\n` + failures.slice(0, 40).join('\n')); process.exit(1); }
console.log('全部通過');
