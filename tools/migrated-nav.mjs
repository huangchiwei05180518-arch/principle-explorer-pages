// 為 site/migrated-courses 的每篇課文產生同一份「上一篇／下一篇」導覽，
// 並把目標已在本區、卻仍停用的連結接回去。
//
//   node tools/migrated-nav.mjs          寫入
//   node tools/migrated-nav.mjs --check  只檢查，有差異就以 1 結束
//
// 順序來源：162 篇讀 site/course-ui.js 的課程資料
// （必修單元的 articles＝主線，optional 單元的 articles＝選修，extensions＝選讀）；
// 其餘 19 篇讀 migrated-nav.lines.json。重跑不會再改動檔案。
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '../site');
const zone = path.join(site, 'migrated-courses');
const base = '/principle-explorer-pages/';

const directories = {
  'discrete-math': ['機率入門', 'nav-probability'],
  combinatorics: ['組合數學', 'nav-combinatorics'],
  probability: ['機率', 'nav-probability'],
  'graph-theory': ['圖論', 'nav-graph-theory'],
  'number-theory': ['數論', 'nav-number-theory'],
  'linear-algebra': ['線性代數', 'nav-linear-algebra'],
};

export const slugOf = href => href.slice(base.length).replace(/[?#].*$/, '').replace(/(?:^|\/)index\.html$/, '').replace(/\/$/, '');
const inZone = slug => Boolean(slug) && existsSync(path.join(zone, slug, 'index.html'));

export function catalogue() {
  const html = readFileSync(path.join(zone, 'index.html'), 'utf8');
  return new Map([...html.matchAll(/<article\b.*?<\/article>/gs)].map(([card]) => [
    card.match(/class="button" href="([^"]+)\/index\.html"/)[1],
    card.match(/<h3>(.*?)<\/h3>/s)[1],
  ]));
}

export function courseData() {
  const source = readFileSync(path.join(site, 'course-ui.js'), 'utf8');
  const start = source.indexOf('const courses=[');
  const end = source.indexOf('\n];', start);
  if (start < 0 || end < 0) throw new Error('course-ui.js 裡找不到 courses 資料');
  return Function('return ' + source.slice(start + 'const courses='.length, end + 2))();
}

export function buildLines() {
  const lines = [];
  for (const course of courseData()) {
    const pick = list => (list ?? []).map(([href]) => slugOf(href)).filter(inZone);
    const main = course.units.filter(unit => !unit.optional).flatMap(unit => pick(unit.articles));
    const elective = course.units.filter(unit => unit.optional).flatMap(unit => pick(unit.articles));
    const extended = course.units.filter(unit => pick(unit.extensions).length);
    if (!main.length && !elective.length && !extended.length) continue;
    if (!directories[course.id]) throw new Error('請在 directories 補上課程：' + course.id);
    const [name, directory] = directories[course.id];
    if (main.length) lines.push({course: name, track: '主線', directory, articles: main});
    if (elective.length) lines.push({course: name, track: '選修', directory, after: main.at(-1), articles: elective});
    for (const unit of extended) {
      lines.push({course: name, track: '選讀', directory, after: pick(unit.articles).at(-1), articles: pick(unit.extensions)});
    }
  }
  const extra = JSON.parse(readFileSync(path.join(here, 'migrated-nav.lines.json'), 'utf8')).lines;
  return [...lines, ...extra.map(line => ({...line, articles: line.articles.map(([slug]) => slug)}))];
}

const relative = (from, to) => path.posix.relative(from, to) + '/index.html';

function renderNav(slug, line, lines, titles) {
  const at = line.articles.indexOf(slug), total = line.articles.length;
  const name = [line.course, line.part, line.track].filter(Boolean).join(' · ');
  const link = (kind, label, target, rel = '') =>
    `<a class="zone-nav-${kind}"${rel && ` rel="${rel}"`} href="${relative(slug, target)}"><small>${label}</small>${titles.get(target)}</a>`;
  const end = text => `<span class="zone-nav-end">${text}</span>`;
  const branches = lines.filter(item => item.after === slug);
  const root = path.posix.relative(slug, '');
  return ['<!-- zone-nav:start -->',
    `<nav class="zone-nav" aria-label="本區前後篇：${name}">`,
    `<p>${name} · 本區第 ${at + 1}／${total} 篇</p>`,
    ...(total === 1 ? [`<span class="zone-nav-end zone-nav-side">這條${line.track}只有這一篇</span>`] : [
      at ? link('prev', '← 上一篇', line.articles[at - 1], 'prev') : end('這是本線第一篇'),
      at < total - 1 ? link('next', '下一篇 →', line.articles[at + 1], 'next') : end('這是本線最後一篇'),
    ]),
    ...branches.map(branch => link('side', '可另' + branch.track, branch.articles[0])),
    ...(line.after ? [link('side', '回主線', line.after)] : []),
    `<a class="zone-nav-up" href="${root}/index.html#${line.directory}">回本區目錄：${line.course}</a>`,
    '</nav>', '<!-- zone-nav:end -->'].join('\n');
}

const anchors = /<a\b([^>]*)>(.*?)<\/a>/gs;
const textOf = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, '');
const hrefOf = attributes => attributes.match(/(?<![-\w])href="([^"]*)"/)?.[1];

// 主站同一篇課文的連結文字 → 目標；同文字有兩個目標時不採用。
function twinTargets(slug) {
  const file = path.join(site, slug, 'index.html'), targets = new Map();
  if (!existsSync(file)) return targets;
  for (const [, attributes, label] of readFileSync(file, 'utf8').matchAll(anchors)) {
    const href = hrefOf(attributes);
    if (!href) continue;
    const key = textOf(label), url = new URL(href, 'https://site' + base + slug + '/').href;
    targets.set(key, targets.has(key) && targets.get(key) !== url ? null : url);
  }
  return targets;
}

// 只接回目標已在本區的連結；主站與外部來源維持原狀。
function restoreLinks(html, slug) {
  const twins = twinTargets(slug);
  return html.replace(anchors, (whole, attributes, label) => {
    if (hrefOf(attributes) !== undefined || !attributes.includes('aria-disabled="true"')) return whole;
    const original = attributes.match(/\sdata-original-href="([^"]*)"/)?.[1];
    const found = original ? new URL(original, 'https://site' + base + slug + '/').href : twins.get(textOf(label));
    if (!found) return whole;
    const url = new URL(found);
    if (url.host !== 'site' || !url.pathname.startsWith(base)) return whole;
    const target = slugOf(url.pathname);
    if (!inZone(target)) return whole;
    const id = decodeURIComponent(url.hash.slice(1));
    if (id && !readFileSync(path.join(zone, target, 'index.html'), 'utf8').includes(` id="${id}"`)) return whole;
    const href = target === slug ? url.hash || 'index.html' : relative(slug, target) + url.hash;
    const rest = attributes.replace(/\s(?:aria-disabled|data-original-href)="[^"]*"/g, '');
    return `<a href="${href}"${rest}>${label}</a>`;
  });
}

export function transform(html, slug, line, lines, titles) {
  let next = html.replace(/<!-- zone-nav:start -->.*?<!-- zone-nav:end -->\n/gs, '').replace(/<link rel="stylesheet" href="[^"]*zone-nav\.css">/g, '');
  next = restoreLinks(next, slug);
  const sheet = path.posix.relative(slug, 'zone-nav.css');
  // 有 CSP 的頁面若只准行內樣式，補上同站樣式；其餘限制不動。
  next = next.replace(/(Content-Security-Policy"\s+content="[^"]*?style-src )(?!'self')/, "$1'self' ");
  next = next.replace('</head>', `<link rel="stylesheet" href="${sheet}"></head>`);
  const close = next.lastIndexOf('</main>');
  if (close < 0) throw new Error(slug + ' 沒有 </main>');
  return next.slice(0, close) + renderNav(slug, line, lines, titles) + '\n' + next.slice(close);
}

export function plan() {
  const titles = catalogue(), lines = buildLines(), placed = new Map();
  for (const line of lines) for (const slug of line.articles) {
    if (!titles.has(slug)) throw new Error('目錄沒有這一篇：' + slug);
    if (placed.has(slug)) throw new Error('重複排序：' + slug);
    placed.set(slug, line);
  }
  const missing = [...titles.keys()].filter(slug => !placed.has(slug));
  if (missing.length) throw new Error('這些課文還沒有順序，請補進課程資料或 migrated-nav.lines.json：\n' + missing.join('\n'));
  return {titles, lines, placed};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {titles, lines, placed} = plan(), check = process.argv.includes('--check'), stale = [];
  for (const [slug, line] of placed) {
    const file = path.join(zone, slug, 'index.html'), before = readFileSync(file, 'utf8');
    const after = transform(before, slug, line, lines, titles);
    if (after === before) continue;
    stale.push(slug);
    if (!check) writeFileSync(file, after);
  }
  console.log(`${placed.size} 篇、${lines.length} 線；${check ? '需更新' : '已更新'} ${stale.length} 篇`);
  if (check && stale.length) {
    console.error('請執行 node tools/migrated-nav.mjs 後再提交：\n' + stale.join('\n'));
    process.exit(1);
  }
}
