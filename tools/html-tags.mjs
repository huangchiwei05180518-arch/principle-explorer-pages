// 照 HTML 的規則逐一讀標籤，給發佈前檢查和索引工具共用。
// 引號內的 > 不會截斷標籤；寫在別的屬性、註解或程式裡的 id="…"、href="…" 不會被當真。
const entities = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
export const decode = value => value.replace(/&(#x?[\da-f]+|\w+);/gi, (whole, name) =>
  name[0] === '#' ? String.fromCodePoint(Number(name[1].toLowerCase() === 'x' ? '0' + name.slice(1) : name.slice(1))) : entities[name] ?? whole);

const raw = new Set(['script', 'style', 'textarea', 'title']); // 內容只是文字，不含標籤

// 依序列出標籤：{name, close, attributes, start, end}。屬性名稱轉小寫，同名的以第一個為準。
export function tags(html) {
  const found = [];
  for (let at = html.indexOf('<'); at !== -1; at = html.indexOf('<', at)) {
    if (html.startsWith('<!--', at)) {
      const comment = /<!--(?:-?>|.*?(?:--!?>|$))/sy;
      comment.lastIndex = at;
      comment.exec(html);
      at = comment.lastIndex;
      continue;
    }
    const opening = /<(\/?)([a-z][^\s/>]*)/iy;
    opening.lastIndex = at;
    const match = opening.exec(html);
    if (!match) { at++; continue; }
    const tag = {name: match[2].toLowerCase(), close: match[1] === '/', attributes: new Map(), start: at};
    const attribute = /[\s/]*(?:([^\s/>][^\s/>=]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>][^\s>]*)))?)?/y;
    for (at = opening.lastIndex; at < html.length && html[at] !== '>';) {
      attribute.lastIndex = at;
      const [whole, name, double, single, bare] = attribute.exec(html);
      if (!whole) break;
      if (name && !tag.attributes.has(name.toLowerCase())) tag.attributes.set(name.toLowerCase(), decode(double ?? single ?? bare ?? ''));
      at = attribute.lastIndex;
    }
    tag.end = ++at;
    found.push(tag);
    if (!tag.close && raw.has(tag.name)) {
      const ending = new RegExp(`</${tag.name}(?=[\\s/>])`, 'gi');
      ending.lastIndex = at;
      at = ending.exec(html)?.index ?? at;
    }
  }
  return found;
}

// 每個標題的 {level, id, label, hidden}。id 在標題本身，或在直接包著它的 section；
// 一個 section 的 id 只給它的第一個 h2。hidden 代表在收合區塊裡，或在 main 之外。
export function headings(html, all = tags(html)) {
  const found = [], sections = [], hasMain = all.some(tag => tag.name === 'main');
  let details = 0, main = 0, open;
  for (const [index, tag] of all.entries()) {
    const step = tag.close ? -1 : 1;
    if (open) open.label += html.slice(all[index - 1].end, tag.start);
    if (tag.name === 'details') details = Math.max(0, details + step);
    else if (tag.name === 'main') main = Math.max(0, main + step);
    else if (tag.name === 'section') tag.close ? sections.pop() : sections.push({id: tag.attributes.get('id')});
    else if (tag.name === 'h1' || tag.name === 'h2') {
      if (tag.close) { open = undefined; continue; }
      const section = tag.name === 'h2' ? sections.at(-1) : undefined;
      open = {level: tag.name, id: tag.attributes.get('id') || section?.id || undefined, label: '', hidden: details > 0 || (hasMain && !main)};
      if (section) section.id = undefined;
      found.push(open);
    }
  }
  return found.map(heading => ({...heading, label: decode(heading.label.replace(/<!--.*?-->/gs, '')).replace(/\s+/g, ' ').trim()}));
}
