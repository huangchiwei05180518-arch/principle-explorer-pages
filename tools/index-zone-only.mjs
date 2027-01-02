// 把「只存在遷移區、主站沒有同名頁」的課文補進站內搜尋索引 site/topic-index.json。
//
//   node tools/index-zone-only.mjs          寫入
//   node tools/index-zone-only.mjs --check  只檢查，有差異就以 1 結束
//
// 標題、別名、小節都直接取自頁面；主站已有同名頁的課文不收，避免同一課出現兩筆。
// 索引若由別處重建，重跑一次即可補回。其他索引列不改、順序不變。
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../site');
const file = path.join(site, 'topic-index.json'), prefix = '/principle-explorer-pages/migrated-courses/';
const domains = {mathematics: '數學', materials: '材料科學'};
const entities = {amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' '};
export const text = html => html.replace(/<[^>]+>/g, '').replace(/&(#x?[\da-f]+|\w+);/gi, (whole, name) =>
  name[0] === '#' ? String.fromCodePoint(Number(name[1].toLowerCase() === 'x' ? '0' + name.slice(1) : name.slice(1))) : entities[name] ?? whole)
  .replace(/\s+/g, ' ').trim();

// HTML 的屬性值可以用雙引號、單引號，或不加引號，三種都要認得。
const inTag = `(?:"[^"]*"|'[^']*'|[^'">])*`;
export const attributeValues = (html, names) => [...html.matchAll(new RegExp(`\\s(?:${names})\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'gi'))]
  .map(([, double, single, bare]) => double ?? single ?? bare);
// 每個 h2 的 [錨點, 標題]；錨點在 h2 本身，或在包著它的 section。
export function sectionHeadings(html) {
  const found = [];
  let outer;
  for (const [, , section, heading, label] of html.matchAll(new RegExp(`<(section\\b(${inTag})|h2\\b(${inTag})>(.*?)</h2)>`, 'gis'))) {
    const [id] = attributeValues(section ?? heading, 'id');
    if (heading === undefined) outer = id;
    else { found.push([id || outer, text(label)]); outer = undefined; }
  }
  return found;
}

export function zoneOnlyRows() {
  const zone = path.join(site, 'migrated-courses');
  return readdirSync(zone, {recursive: true}).map(name => name.split(path.sep).join('/'))
    .filter(name => name.endsWith('/index.html')).map(name => name.slice(0, -'/index.html'.length))
    .filter(slug => !existsSync(path.join(site, slug, 'index.html'))).sort()
    .map(slug => {
      const html = readFileSync(path.join(zone, slug, 'index.html'), 'utf8');
      const [alias, course] = text(html.match(/<title>(.*?)<\/title>/s)[1]).split('｜');
      const title = text(html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)[1]), domain = domains[slug.split('/')[0]];
      if (!domain || !course) throw new Error(slug + ' 看不出領域或課程');
      const sections = sectionHeadings(html);
      if (!sections.length || sections.some(([id]) => !id)) throw new Error(slug + ' 有小節沒有錨點');
      const trail = [domain, '數學與材料學習區', course];
      return [`${prefix}${slug}/`, title, '文章', trail.join(' / '), sections, alias === title ? [] : [alias],
        {path: trail, status: null, pre: null, start: null}];
    });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const before = readFileSync(file, 'utf8'), added = zoneOnlyRows();
  const rows = [...JSON.parse(before).filter(([url]) => !url.startsWith(prefix)), ...added].sort(([a], [b]) => a < b ? -1 : 1);
  const after = JSON.stringify(rows) + '\n', stale = after !== before;
  if (stale && !process.argv.includes('--check')) writeFileSync(file, after);
  console.log(`索引 ${rows.length} 筆，其中遷移區獨有 ${added.length} 篇${stale ? '' : '；已是最新'}`);
  if (stale && process.argv.includes('--check')) { console.error('索引的遷移區列和課文不一致，或整份順序不對，請執行 node tools/index-zone-only.mjs'); process.exit(1); }
}
