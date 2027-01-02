// 發佈前的靜態檢查：node tools/check-site.mjs
// 全站站內連結與錨點、遷移區篇數與導覽、搜尋固定查詢、各課自帶的 test.mjs。
import {spawnSync as spawn} from 'node:child_process';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {text} from './index-zone-only.mjs';
import {catalogue, courseData, plan, slugOf} from './migrated-nav.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, '../site');
const base = '/principle-explorer-pages/', failures = [];
// 子程序被中斷、輸出過大或根本沒啟動時，status 是 null 而不是 0；一律當成失敗，並寫出原因。
const spawnSync = (...call) => {
  const result = spawn(...call);
  if (result.status !== null) return result;
  return {...result, status: 1, stderr: `${result.stderr ?? ''}\n檢查沒有跑完：${result.error?.message ?? result.signal}`};
};
const fail = (title, items) => { if (items.length) failures.push(`${title}（${items.length}）\n  ` + items.slice(0, 20).join('\n  ')); };
const files = readdirSync(site, {recursive: true}).map(file => file.split(path.sep).join('/'));
const pages = files.filter(file => file.endsWith('.html'));
const html = new Map(pages.map(page => [page, readFileSync(path.join(site, page), 'utf8')]));

function resolve(pathname) {
  if (typeof pathname !== 'string' || !pathname.startsWith(base) || /[?#]/.test(pathname)) return undefined;
  let local;
  try { local = decodeURIComponent(pathname.slice(base.length)); } catch { return undefined; }
  const choices = !local || local.endsWith('/') ? [local + 'index.html'] : [local, local + '/index.html', local + '.html'];
  return choices.find(choice => existsSync(path.join(site, choice)) && statSync(path.join(site, choice)).isFile());
}

// 1. 站內連結、圖片、樣式與程式
const ids = new Map(), broken = [], anchors = [];
const idsOf = page => ids.get(page) ?? ids.set(page, new Set([...html.get(page).matchAll(/\bid=["']?([^"'\s>]+)/g)].map(match => match[1]))).get(page);
let links = 0;
for (const [page, source] of html) {
  const markup = source.replace(/(<script\b[^>]*>).*?<\/script>/gs, '$1');
  for (const [, value] of markup.matchAll(/<(?:a|link|img|script|source|iframe)\b[^>]*?\s(?:href|src)="([^"]*)"/g)) {
    const url = new URL(value.replaceAll('&amp;', '&'), 'https://site' + base + page);
    if (url.host !== 'site') continue;
    links++;
    const target = url.pathname.startsWith(base) && resolve(url.pathname);
    if (!target) broken.push(`${page} → ${value}`);
    else if (url.hash.length > 1 && html.has(target) && !idsOf(target).has(decodeURIComponent(url.hash.slice(1)))) anchors.push(`${page} → ${value}`);
  }
}
fail('站內連結或資源不存在', broken);
fail('站內錨點不存在', anchors);

// 2. 每頁都要有 viewport
fail('缺 viewport', pages.filter(page => !/<meta[^>]*name="viewport"/.test(html.get(page))));

// 3. 遷移區：目錄、檔案、標示篇數一致；導覽是最新的
const zonePages = pages.filter(page => /^migrated-courses\/.+\/index\.html$/.test(page)).map(page => page.slice('migrated-courses/'.length, -'/index.html'.length));
const titles = catalogue(), zoneIndex = html.get('migrated-courses/index.html');
fail('課文不在遷移區目錄', zonePages.filter(slug => !titles.has(slug)));
fail('目錄指向不存在的課文', [...titles.keys()].filter(slug => !zonePages.includes(slug)));
const stated = Number(zoneIndex.match(/class="badge">(\d+) 篇/)?.[1]);
if (stated !== zonePages.length) fail('遷移區標示篇數不符', [`標示 ${stated}，實有 ${zonePages.length}`]);
let lines = 0;
try {
  const {lines: all, placed} = plan();
  lines = all.length;
  // 獨立對一次課程資料：選修單元的課文不能排進主線，必修單元的不能排進選修
  fail('主線／選修分類不符課程資料', courseData().flatMap(course => course.units.flatMap(unit => unit.articles
    .map(([href]) => slugOf(href))
    .filter(slug => placed.has(slug) && (placed.get(slug).track === '選修') !== Boolean(unit.optional))
    .map(slug => `${course.id}「${unit.title}」${slug} 標成${placed.get(slug).track}`))));
} catch (error) { fail('遷移區課文順序', [error.message]); }
const nav = spawnSync(process.execPath, [path.join(here, 'migrated-nav.mjs'), '--check'], {encoding: 'utf8'});
if (nav.status) fail('遷移區導覽不是最新', [nav.stderr.trim().split('\n').slice(0, 20).join('\n  ')]);

// 4. 搜尋索引要和課文一致，再跑固定查詢：[查詢, 前三筆必須出現的網址片段]
const source = readFileSync(path.join(site, 'topic-finder.js'), 'utf8');
const context = vm.createContext({document: {querySelector: () => null}});
vm.runInContext(source.replace("const box=document.querySelector('#find-topic');", "globalThis.findTopics=findTopics;$&"), context);
const rows = JSON.parse(readFileSync(path.join(site, 'topic-index.json'), 'utf8'));
const zoneRows = spawnSync(process.execPath, [path.join(here, 'index-zone-only.mjs'), '--check'], {encoding: 'utf8'});
if (zoneRows.status) fail('搜尋索引與遷移區課文不符', [zoneRows.stderr.trim()]);
const listed = rows.map(([url]) => url), known = new Set(listed), squeeze = value => value.replace(/\s+/g, '');
const indexExceptions = JSON.parse(readFileSync(path.join(here, 'search-index-exceptions.json'), 'utf8'));
const titleAllowed = (url, title, heading) => {
  const entry = indexExceptions.titleExceptions?.[url];
  return Boolean(entry && squeeze(entry.index ?? '') === squeeze(title) && squeeze(entry.page ?? '') === squeeze(heading));
};
function pageSectionAnchors(pageHtml) {
  let body = (pageHtml.match(/<main\b[^>]*>(.*)<\/main>/s)?.[1] ?? pageHtml)
    .replace(/<script\b[^>]*>.*?<\/script>/gs, '').replace(/<!--.*?-->/gs, '');
  for (let prev; prev !== body;) { prev = body; body = body.replace(/<details\b[^>]*>(?:(?!<details\b).)*?<\/details>/gs, ''); }
  return [...new Set([...body.matchAll(/(?:<section\b[^>]*?\sid="([^"]+)"[^>]*>(?:(?!<section\b|<h2\b).)*)?<h2\b([^>]*)>(.*?)<\/h2>/gs)]
    .map(([, outer, attrs]) => attrs.match(/\sid="([^"]+)"/)?.[1] ?? outer).filter(Boolean))];
}
fail('搜尋索引重複', listed.filter((url, index) => listed.indexOf(url) !== index));
fail('搜尋索引漏收課程資料裡的頁面', [...new Set(courseData().flatMap(course => [course.href, ...course.units.flatMap(unit =>
  [unit.href, ...[...unit.articles, ...(unit.extensions ?? [])].map(([href]) => href), ...(unit.labs ?? []).map(({href}) => href)])])
  .map(href => href.replace(/[?#].*$/, '')))].filter(href => !known.has(href)));
fail('搜尋索引與頁面不符', rows.flatMap(([url, title, kind, , sections = []]) => {
  const page = resolve(url);
  if (!html.has(page)) return [`${url} 沒有這一頁`];
  const pageHtml = html.get(page);
  const heading = text(pageHtml.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1] ?? '');
  const titleOk = squeeze(heading) === squeeze(title) || titleAllowed(url, title, heading);
  const sectionIds = new Set(sections.map(([id]) => id));
  const allowedMissing = new Set(indexExceptions.unindexedSectionAnchors?.[url] ?? []);
  const missingSections = kind === '文章' && !url.startsWith(`${base}migrated-courses/`)
    ? pageSectionAnchors(pageHtml).filter(id => !sectionIds.has(id) && !allowedMissing.has(id)) : [];
  return [...(titleOk ? [] : [`${url} 索引標題「${title}」，頁面是「${heading}」`]),
    ...sections.filter(([id]) => !idsOf(page).has(id)).map(([id]) => `${url} 沒有小節 #${id}`),
    ...(kind === '文章' && !sections.length ? [`${url} 索引沒有任何小節`] : []),
    ...missingSections.map(id => `${url} 索引漏收小節 #${id}`)];
}));
const queries = JSON.parse(readFileSync(path.join(here, 'search-cases.json'), 'utf8'));
fail('搜尋固定查詢', queries.filter(([query, expected]) =>
  !context.findTopics(rows, query).slice(0, 3).some(item => item.url.includes(expected)))
  .map(([query, expected]) => `「${query}」前三筆沒有 ${expected}`));

// 5. 課文自帶的測試
const tests = files.filter(file => /(^|\/)test\.mjs$/.test(file));
fail('課文測試', tests.filter(file => spawnSync(process.execPath, [path.join(site, file)], {stdio: 'ignore'}).status));

// 待使用者決定，只提醒、不擋發佈
const drafts = zonePages.filter(slug => /noindex|私樣|私有舊版|未發布/.test(html.get(`migrated-courses/${slug}/index.html`)));
if (drafts.length) console.log(`::warning::${drafts.length} 篇遷移課文仍有 noindex 或「私有／未發布」字樣，待決定是否清除`);

console.log(`${pages.length} 頁、${links} 條站內連結、遷移區 ${zonePages.length} 篇 ${lines} 線、搜尋索引 ${rows.length} 筆、固定查詢 ${queries.length} 題、課文測試 ${tests.length} 個`);
if (failures.length) { console.error('\n未通過：\n' + failures.join('\n')); process.exit(1); }
console.log('全部通過');
