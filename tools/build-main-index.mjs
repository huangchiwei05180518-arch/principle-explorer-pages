// 主站搜尋索引產生器（原型）：從課文頁面與課程資料重建主站各列，再和現有索引逐筆比對。
//
//   node tools/build-main-index.mjs               只印差異統計
//   node tools/build-main-index.mjs --out <資料夾>  另存重建結果 rows.json 與差異清單 differences.md
//
// 出現「頁面已改、索引沒跟上」「列數不同」「列順序不同」「未分類」差異時以 1 結束。
// 不會改 site/topic-index.json，也拒絕把結果寫進 site/。
// 重建只讀頁面、course-ui.js、Lab 清單；現有索引只用來比對，不參與重建。
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {courseData} from './migrated-nav.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, '../site');
const base = '/principle-explorer-pages/', zone = base + 'migrated-courses/';
const entities = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0'};
const decode = value => value.replace(/&(#x?[\da-f]+|\w+);/gi, (whole, name) => name[0] !== '#' ? entities[name] ?? whole
  : String.fromCodePoint(name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1))));
const textOf = html => decode(html.replace(/<(script|style)\b.*?<\/\1>/gs, '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const attribute = (attributes, name) => {
  for (const [, key, eq, a, b, c] of attributes.matchAll(/\s([a-z][\w:-]*)(?:(\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>/]+)))?/gi))
    if (eq && key.toLowerCase() === name) return decode(a ?? b ?? c) || null;
  return null;
};
const omitted = attributes => /\sdata-toc-omit(?![-\w])/.test(attributes);
const list = value => value ? value.split('|').map(item => item.trim()).filter(Boolean) : [];
const bare = href => href.replace(/[?#].*$/, '');
const json = file => JSON.parse(readFileSync(path.join(site, file), 'utf8'));
const strip = html => html.replace(/<!--.*?-->|<(script|style|template)\b.*?<\/\1>/gis, '');

function pageFile(url) {
  const local = decodeURIComponent(bare(url).slice(base.length));
  const file = [local + (local.endsWith('/') ? 'index.html' : ''), local + '/index.html', local + '.html']
    .find(name => existsSync(path.join(site, name)) && statSync(path.join(site, name)).isFile());
  if (!file) throw new Error(url + ' 沒有這一頁');
  return path.join(site, file);
}

export function readIds(html) {
  const ids = new Set();
  for (const [, attributes] of strip(html).matchAll(/<[a-z][\w:-]*\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi)) {
    const id = attribute(attributes, 'id');
    if (id) ids.add(id);
  }
  return ids;
}

// 一頁裡搜尋會用到的部分：大標題、別名，以及小節（每個 h2，加上標了教學用語的 h3 以下標題）。
// 錨點取標題自己的 id，沒有就取最近一層有 id 的容器；只能落在整頁 main 的不收，點了等於回到頁首。
export function readPage(html) {
  const source = strip(html);
  const open = [], sections = [];
  let title = null, aliases = [];
  for (const match of source.matchAll(/<(\/?)(section|article|div|details|aside|main|figure|header|nav|h[1-6])\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/g)) {
    const [whole, closing, tag, attributes] = match;
    if (!/^h\d$/.test(tag)) {
      if (!closing) open.push([tag, attribute(attributes, 'id'), tag === 'details' || omitted(attributes)]);
      else { const at = open.findLastIndex(([name]) => name === tag); if (at >= 0) open.length = at; }
      continue;
    }
    if (closing) continue;
    const start = match.index + whole.length, label = textOf(source.slice(start, source.indexOf(`</${tag}>`, start)));
    if (tag === 'h1') { if (title === null) { title = label; aliases = list(attribute(attributes, 'data-search-alias')); } continue; }
    const terms = list(attribute(attributes, 'data-topic-terms'));
    // 不進本頁目錄、或包在收合區裡的段落，除非另標教學用語，否則不收。
    if (!terms.length && (tag !== 'h2' || omitted(attributes) || open.some(([, , hidden]) => hidden))) continue;
    const id = attribute(attributes, 'id') ?? open.findLast(([name, value]) => value && name !== 'main')?.[1];
    if (id) sections.push(terms.length ? [id, label, terms] : [id, label]);
  }
  return {title, aliases, sections};
}

function row(url, kind, context, metadata, {sections = true, aliases} = {}) {
  const page = readPage(readFileSync(pageFile(url), 'utf8'));
  return [url, page.title, kind, context.join(' / '), sections ? page.sections : [], aliases ?? page.aliases, metadata];
}

export function build() {
  const rows = new Map(), courses = courseData(), units = courses.flatMap(course => course.units.map(unit => ({course, unit})));
  const add = item => { if (!rows.has(item[0])) rows.set(item[0], item); };
  const trail = ({course, unit}) => [course.domain, course.title, unit.title];
  for (const course of courses) {
    const core = course.units.filter(unit => !unit.optional);
    add(row(course.href, '課程', [course.domain], {course: course.id, path: [course.domain, course.title], start: `從〈${core[0].title}〉開始`}, {sections: false}));
    course.units.forEach((unit, index) => {
      const info = {course: course.id, unit: unit.href, path: trail({course, unit})};
      // 選修單元與必修單元都回顧「排在它前面的最後一個必修單元」。
      const before = course.units.slice(0, index).filter(item => !item.optional).at(-1);
      const review = before ? `可先回顧〈${before.title}〉` : '本課程第一單元，可從這裡開始';
      const articles = unit.articles, extensions = unit.extensions ?? [];
      const lesson = (href, status, start, label = []) => add(row(bare(href), '文章', [...info.path, ...label], {...info, status, pre: null, start}));
      articles.forEach(([href], at) => lesson(href, unit.optional ? '選修' : null, at ? `建議先讀〈${articles[at - 1][1]}〉` : review));
      // 選讀不分先後，都接在單元最後一篇課文之後。
      for (const [href] of extensions) lesson(href, unit.extensionLabel ?? '選讀', articles.length ? `建議先讀〈${articles.at(-1)[1]}〉` : review, [unit.extensionLabel ?? '選讀']);
      if (!rows.has(bare(unit.href))) add(row(unit.href, '單元', info.path.slice(0, 2), {...info, status: unit.optional ? '選修' : null, pre: null, start: review}, {sections: false}));
    });
  }

  // Lab 與診斷：編號就是所屬單元在全站課程資料裡的順序。
  const orderOf = href => units.findIndex(({unit}) => unit.href === href);
  const activity = (url, kind, unitHref, start, more = {}) => {
    const order = orderOf(unitHref), owner = units[order];
    if (!owner) throw new Error(url + ' 找不到所屬單元 ' + unitHref);
    const {aliases, sections = false, ...extra} = more, info = {course: owner.course.id, unit: unitHref, path: trail(owner), start, activityOrder: order, ...extra};
    if (extra.units) delete info.unit;
    add(row(url, kind, info.path, info, {aliases, sections}));
  };
  for (const lab of json('mathematics/labs/catalogue.json'))
    activity(lab.href, 'Lab', lab.unit, '可直接開始，頁內提供操作所需的規則', {aliases: lab.keywords});
  const source = readFileSync(path.join(site, 'course-ui.js'), 'utf8');
  const diagnostics = JSON.parse(source.match(/const diagnosticPaths=(\{[^}]*\})/)[1].replaceAll("'", '"'));
  for (const [href, unit] of Object.entries(diagnostics))
    activity(href.endsWith('.html') || !existsSync(path.join(site, href.slice(base.length), 'index.html')) ? href.replace(/(\.html)?$/, '.html') : href + '/', '診斷', unit, '建議先讀完本單元再做診斷');
  for (const unit of json('courses/progress-labs.json')) for (const [href, , , start] of unit.labs)
    if (!rows.has(href)) {
      // 課程資料自己列出的 Lab 有摘要；其餘是跨單元的 UVM Lab，索引用 units 清單記。
      const own = units.find(item => item.unit.href === unit.href).unit.labs?.find(lab => lab.href === href);
      activity(href, 'Lab', unit.href, own ? '可直接開始' : start, {sections: true, ...(own ? {summary: own.summary} : {units: [unit.href]})});
    }
  return [...rows.values()].sort(([a], [b]) => a < b ? -1 : 1);
}

// 差異類別：名稱、說明。前七類是人工寫進索引的內容，頁面沒有對應標記。
export const classes = {
  term: ['人工段落詞：頁面沒有這串字', '刻意另寫的教學用語，當搜尋詞指到某個小節。頁面整頁都找不到這串字。'],
  phrase: ['人工段落詞：頁面別處有這串字', '同樣是另加的搜尋詞，字面在頁面出現過，但不是那個小節的標題。'],
  alias: ['人工補充別名', '頁面的 data-search-alias 沒有這些詞，只寫在索引。'],
  prerequisite: ['人工先備說明', '索引手寫了先備條件，並取代自動產生的「建議先讀／可先回顧」。頁面沒有可讀取的標記。'],
  place: ['人工位置名稱', '索引的位置文字和課程資料的單元名稱不同，同一列的 path 仍是課程資料的名稱。'],
  units: ['跨單元 Lab', '這個 Lab 橫跨多個單元。Lab 清單只記一個單元，其餘是索引手寫。'],
  start: ['人工起點說明', 'Lab 的開始說明是手寫的，清單裡沒有。'],
  missing: ['索引漏收小節', '頁面有錨點、也符合收錄規則的小節，現有索引沒有。這類是索引落後，不是刻意不同。'],
  stale: ['頁面已改、索引沒跟上', '標題、小節文字、錨點或教學用語和頁面不一致。'],
  rows: ['列數不同', '只有一邊有這一列。'],
  order: ['列順序不同', '兩邊都有這幾列，但排列順序和重建結果不一致。'],
  other: ['未分類', '不屬於以上任何一類，要先查清楚。'],
};
export const failureTypes = new Set(['stale', 'rows', 'order', 'other']);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const squeeze = value => value.replace(/\s+/g, '');
const pageText = url => squeeze(textOf(readFileSync(pageFile(url), 'utf8')));
export const pageIds = url => readIds(readFileSync(pageFile(url), 'utf8'));

export function compare(rebuilt, current, textAt = pageText, idsAt = pageIds) {
  const fresh = new Map(rebuilt.map(item => [item[0], item])), known = new Set(current.map(([url]) => url)), found = [];
  const rebuiltPos = new Map(rebuilt.map(([url], index) => [url, index]));
  const idsCache = new Map(), idsOf = url => idsCache.get(url) ?? idsCache.set(url, idsAt(url)).get(url);
  for (const item of rebuilt) if (!known.has(item[0])) found.push({type: 'rows', url: item[0], field: '整列', current: null, rebuilt: item[1]});
  const currentOrder = [], seen = new Set();
  for (const [index, [url]] of current.entries()) {
    if (seen.has(url) || !fresh.has(url)) continue;
    seen.add(url);
    currentOrder.push({url, index});
  }
  const rebuiltOrder = rebuilt.filter(([url]) => seen.has(url));
  for (let i = 0; i < currentOrder.length; i++) {
    const {url, index} = currentOrder[i];
    if (url !== rebuiltOrder[i][0])
      found.push({type: 'order', url, field: '列順序', current: `第 ${index + 1} 列`, rebuilt: `第 ${rebuiltPos.get(url) + 1} 列`});
  }
  for (const [index, old] of current.entries()) {
    const url = old[0], now = fresh.get(url), note = (type, field, before, after) => found.push({type, url, field, current: before ?? null, rebuilt: after ?? null});
    if (!now || current.findIndex(([href]) => href === url) !== index) { note('rows', '整列', old[1], null); continue; }
    if (old[1] !== now[1]) note('stale', '標題', old[1], now[1]);
    if (old[2] !== now[2]) note('other', '類型', old[2], now[2]);

    const fixed = old[4].filter(section => !section[3]), pages = [...now[4]];
    for (const [id, label, , assigned] of old[4]) if (assigned) {
      if (!idsOf(url).has(id)) note('stale', '#' + id, label, '頁面無此錨點');
      else note(textAt(url).includes(squeeze(label)) ? 'phrase' : 'term', '#' + id, label, pages.find(section => section[0] === id)?.[1]);
    }
    const kept = [];
    for (const section of pages) {
      if (fixed.some(item => same(item, section))) kept.push(section);
      else if (!fixed.some(item => item[0] === section[0] || item[1] === section[1])) note('missing', '#' + section[0], null, section[1]);
    }
    const unmatched = fixed.filter(item => !pages.some(section => same(item, section)));
    for (const item of unmatched) note('stale', '#' + item[0], item.slice(1), pages.find(section => section[0] === item[0] || section[1] === item[1]));
    if (!unmatched.length && !same(kept, fixed)) note('other', '小節順序', fixed.map(([id]) => id), kept.map(([id]) => id));

    const extra = old[5].filter(alias => !now[5].includes(alias));
    if (!same(old[5], now[5])) note(same(old[5].slice(0, now[5].length), now[5]) ? 'alias' : 'stale', '別名', extra, now[5].filter(alias => !old[5].includes(alias)));

    const a = old[6], b = now[6], keys = new Set([...Object.keys(a), ...Object.keys(b)].filter(key => !same(a[key], b[key])));
    const place = old[3] !== now[3];
    if (a.units?.length > 1 && keys.delete('units')) { keys.delete('path'); note('units', '單元、位置', [a.units.length + ' 個單元', old[3]], [(b.units?.length ?? 0) + ' 個單元', now[3]]); }
    else if (place) note(a.path.length === 3 && same(a.path, b.path) ? 'place' : 'other', '位置', old[3], now[3]);
    if (a.pre && !b.pre && a.start === null && keys.delete('pre')) { keys.delete('start'); note('prerequisite', '先備', a.pre, b.start); }
    if (old[2] === 'Lab' && keys.delete('start')) note('start', '起點', a.start, b.start);
    for (const key of keys) note('other', key, a[key], b[key]);
  }
  return found;
}

const show = value => value === null ? '—' : [value].flat(2).join('、').replaceAll('|', '\\|');
export function report(rebuilt, current, found) {
  const changed = new Set(found.map(item => item.url)), lines = ['# 主站搜尋索引：重建結果與現有索引的差異', '',
    '由 `node tools/build-main-index.mjs --out <資料夾>` 產生，不要手改。', '',
    `重建 ${rebuilt.length} 列，現有 ${current.length} 列；${current.length - current.filter(([url]) => changed.has(url)).length} 列完全相同，${changed.size} 列有差異，共 ${found.length} 筆。`, '',
    '| 類別 | 筆數 | 頁數 | 說明 |', '|---|--:|--:|---|'];
  const groups = Object.entries(classes).map(([type, [name, meaning]]) => [name, meaning, found.filter(item => item.type === type)]);
  for (const [name, meaning, items] of groups) lines.push(`| ${name} | ${items.length} | ${new Set(items.map(item => item.url)).size} | ${meaning} |`);
  for (const [name, , items] of groups) {
    if (!items.length) continue;
    lines.push('', `## ${name}（${items.length}）`, '', '| 頁面 | 欄位 | 現有索引 | 重建 |', '|---|---|---|---|');
    for (const item of items) lines.push(`| ${item.url.slice(base.length)} | ${show(item.field)} | ${show(item.current)} | ${show(item.rebuilt)} |`);
  }
  return lines.join('\n') + '\n';
}

export const currentRows = () => json('topic-index.json').filter(([url]) => !url.startsWith(zone));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rebuilt = build(), current = currentRows(), found = compare(rebuilt, current), text = report(rebuilt, current, found);
  console.log(text.split('\n## ')[0].trim());
  const at = process.argv.indexOf('--out');
  if (at > 0) {
    const out = path.resolve(process.argv[at + 1] ?? '');
    if (!process.argv[at + 1] || !path.relative(site, out).startsWith('..')) throw new Error('--out 要給 site/ 以外的資料夾');
    mkdirSync(out, {recursive: true});
    writeFileSync(path.join(out, 'rows.json'), JSON.stringify(rebuilt) + '\n');
    writeFileSync(path.join(out, 'differences.md'), text);
  }
  const problems = found.filter(item => failureTypes.has(item.type));
  if (problems.length) {
    for (const item of problems.slice(0, 20))
      console.error(`${classes[item.type][0]} | ${item.url.slice(base.length)} | ${show(item.field)} | 現有: ${show(item.current)} | 重建: ${show(item.rebuilt)}`);
    if (problems.length > 20) console.error(`... 另有 ${problems.length - 20} 筆`);
    process.exit(1);
  }
}
