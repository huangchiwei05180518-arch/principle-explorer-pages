// 每篇課文該有哪些平台圖、數字和連結，寫在 bindings.json。改寫課文時少一個或多一個，都會在這裡擋下。
// 只看連結或只看「有沒有用到」不夠：留著連結、刪光圖和數字也會通過。
import {readFileSync} from 'node:fs';
import {tags} from '../html-tags.mjs';

export const expected = JSON.parse(readFileSync(new URL('./bindings.json', import.meta.url), 'utf8'));
export const KINDS = {figures: '圖', values: '數字', links: '平台連結'};
const all = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1].replaceAll('&amp;', '&'));
// 先拿掉註解，註解掉的圖不算數。數字要真的是工具會填的 span，裡面不能再包別的標籤。
export function bindingsOf(html) {
  const text = html.replace(/<!--.*?-->/gs, '');
  return {
    figures: all(text, /<figure\b[^>]*\bdata-elab="([^"]+)"[^>]*>\s*<svg\b/g),
    values: all(text, /<span\b[^>]*\bdata-elab-value="([^"]+)"[^>]*>[^<]+<\/span>/g),
    links: all(text, /<a\b[^>]*\bhref="\/principle-explorer-pages\/courses\/labs\/elab\/\?([^"]+)"[^>]*>[^<]+<\/a>/g),
  };
}
// 標籤用發佈前檢查那一套規則來讀，大小寫、引號寫法和註解都照 HTML 的規定；寫在註解裡的不算。
const graphics = new Set(['img', 'svg', 'canvas', 'object', 'embed', 'iframe', 'video']);
export const platformFigures = html => tags(html).filter(tag => !tag.close && tag.attributes.has('data-elab'));
// 換成平台圖後，不能還留著舊圖，不然讀者會看到兩張。figure 可以一層包一層，所以看最外層的整棵：
// 裡面只要有平台圖，任何一層還有別的圖都算留著舊圖。
export function leftovers(html) {
  const made = [...html.matchAll(/<!-- elab:start -->.*?<!-- elab:end -->/gs)].map(match => [match.index, match.index + match[0].length]), groups = [];
  let depth = 0, group;
  for (const tag of tags(html)) {
    if (tag.name === 'figure') {
      if (!tag.close && !depth++) groups.push(group = {ids: [], old: []});
      if (tag.close && depth && !--depth) group = undefined;
    }
    if (!group || tag.close) continue;
    if (tag.name === 'figure' && tag.attributes.has('data-elab')) group.ids.push(tag.attributes.get('data-elab'));
    else if (graphics.has(tag.name) && !made.some(([from, to]) => tag.start >= from && tag.start < to)) group.old.push(tag.name);
  }
  return groups.filter(({ids, old}) => ids.length && old.length).map(({ids, old}) => `${ids.join('、')} 旁邊還留著舊圖（${old.join('、')}），會變成兩張`);
}
// 改寫課文時用 data-platform-figure 標出想要的圖；還沒接上電路定義的列出來。
export const waiting = html => tags(html).filter(({name, close, attributes}) => name === 'figure' && !close && attributes.has('data-platform-figure') && !attributes.has('data-elab')).map(tag => tag.attributes.get('data-platform-figure'));
const minus = (list, other) => { const rest = [...other]; return list.filter(item => { const at = rest.indexOf(item); if (at < 0) return true; rest.splice(at, 1); return false; }); };
export function compareBindings(page, html, wanted = expected[page]) {
  if (!wanted) return [`${page} 用了平台的圖或數字，但 tools/elab/bindings.json 沒有這一頁`];
  const got = bindingsOf(html);
  return Object.entries(KINDS).flatMap(([kind, name]) => {
    const lost = minus(wanted[kind], got[kind]), extra = minus(got[kind], wanted[kind]);
    return [...(lost.length ? [`${page} 少了 ${lost.length} 個${name}：${lost.join('、')}`] : []), ...(extra.length ? [`${page} 多了 ${extra.length} 個${name}：${extra.join('、')}。確定要加，請寫進 tools/elab/bindings.json`] : [])];
  });
}
