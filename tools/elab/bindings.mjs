// 每篇課文該有哪些平台圖、數字和連結，寫在 bindings.json。改寫課文時少一個或多一個，都會在這裡擋下。
// 只看連結或只看「有沒有用到」不夠：留著連結、刪光圖和數字也會通過。
import {readFileSync} from 'node:fs';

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
const figuresOf = html => html.match(/<figure\b(?:(?!<figure\b).)*?<\/figure>/gs) ?? [], tagOf = figure => /^<figure\b[^>]*>/.exec(figure)[0];
// 換成平台圖後，同一個 figure 裡不能還留著舊圖，不然讀者會看到兩張。
export const leftovers = html => figuresOf(html).filter(figure => /\bdata-elab="/.test(tagOf(figure))).flatMap(figure => {
  const rest = figure.replace(/<!-- elab:start -->.*?<!-- elab:end -->/gs, '').replace(/<!--.*?-->/gs, ''), found = rest.match(/<(?:img|svg|picture|canvas|object)\b/g);
  return found ? [`${/data-elab="([^"]+)"/.exec(figure)[1]} 這張圖裡還有 ${found.length} 個舊圖，會變成兩張`] : [];
});
// 改寫課文時用 data-platform-figure 標出想要的圖；還沒接上電路定義的列出來。
export const waiting = html => [...html.replace(/<!--.*?-->/gs, '').matchAll(/<figure\b[^>]*>/g)].map(match => match[0]).filter(tag => /\bdata-platform-figure="/.test(tag) && !/\bdata-elab="/.test(tag)).map(tag => /data-platform-figure="([^"]*)"/.exec(tag)[1]);
const minus = (list, other) => { const rest = [...other]; return list.filter(item => { const at = rest.indexOf(item); if (at < 0) return true; rest.splice(at, 1); return false; }); };
export function compareBindings(page, html, wanted = expected[page]) {
  if (!wanted) return [`${page} 用了平台的圖或數字，但 tools/elab/bindings.json 沒有這一頁`];
  const got = bindingsOf(html);
  return Object.entries(KINDS).flatMap(([kind, name]) => {
    const lost = minus(wanted[kind], got[kind]), extra = minus(got[kind], wanted[kind]);
    return [...(lost.length ? [`${page} 少了 ${lost.length} 個${name}：${lost.join('、')}`] : []), ...(extra.length ? [`${page} 多了 ${extra.length} 個${name}：${extra.join('、')}。確定要加，請寫進 tools/elab/bindings.json`] : [])];
  });
}
