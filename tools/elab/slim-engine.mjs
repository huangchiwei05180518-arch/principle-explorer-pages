// 由原版引擎產生瘦身版。用法：node tools/elab/slim-engine.mjs [--check]
// 原版 engine.mjs 不改。產物：engine-slim.mjs（膠水碼）和 spice-<雜湊>.wasm.gz（ngspice 本體）。
// 只做四件事：同一份 WebAssembly 只留一份並先壓縮、移除沒有實驗使用的製程模型檔、改由外部載入 WebAssembly、
// 啟動失敗時回報錯誤。
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {gunzipSync, gzipSync} from 'node:zlib';

const dir = new URL('../../site/courses/labs/cmos/', import.meta.url);
const read = name => readFileSync(new URL(name, dir));
const sha = data => createHash('sha256').update(data).digest('hex');
const only = (text, needle) => {
  const at = text.indexOf(needle);
  if (at < 0 || text.indexOf(needle, at + 1) >= 0) throw Error(`原版引擎的結構和預期不同：${needle.slice(0, 60)}`);
  return at;
};
const cut = (text, from, to, put = '') => {
  const start = only(text, from), end = text.indexOf(to, start);
  if (end < 0) throw Error(`找不到結尾：${to.slice(0, 60)}`);
  return text.slice(0, start) + put + text.slice(end);
};

let code = read('engine.mjs').toString('utf8');
const embedded = [...code.matchAll(/data:application\/wasm;base64,([A-Za-z0-9+/=]+)/g)].map(match => Buffer.from(match[1], 'base64'));
if (embedded.length !== 2 || !embedded[0].equals(embedded[1])) throw Error('原版引擎應內嵌兩份相同的 WebAssembly');
const wasm = embedded[0], wasmFile = `spice-${sha(wasm).slice(0, 8)}.wasm.gz`;

code = code.replace(/data:application\/wasm;base64,[A-Za-z0-9+/=]+/g, 'data:application/wasm;base64,');
code = cut(code, '// src/models/gf180/gf180.ts', 'class t {', 'var o = ');
code = cut(code, 'r.FS?.writeFile("/modelcard.FreePDK45"', 'r.setHandleThings(');
code = cut(code, 'if (typeof process < "u" && process.versions?.node) {', 'let r = this.spiceModule;');
code = cut(code, 'async function le(e) {', 'async function ue(', 'function le() {\n\t\treturn loadWasm();\n\t}\n\t');
code = cut(code, 'if (!e) try {', 'return ue(t, n);');
// 原版啟動失敗時 start() 永遠不會結束，這裡改成會回報錯誤。
code = cut(code, 'new Promise((e) => {\n\t\tthis.initPromiseResolve = e;', ', this.startPromise);',
  'new Promise((e, t) => {\n\t\tthis.initPromiseResolve = e, this.startInternal().catch(t);\n\t}))');
code = `// 由 tools/elab/slim-engine.mjs 產生，請勿手改。來源：engine.mjs（EEcircuit-engine，MIT，見 EEcircuit-LICENSE.txt）。
async function loadWasm() {
	const url = new URL("./${wasmFile}", import.meta.url);
	let bytes;
	if (url.protocol === "file:") {
		const { readFile } = await import("node:fs/promises");
		bytes = new Uint8Array(await readFile(url));
	} else {
		const response = await fetch(url);
		if (!response.ok) throw Error("模擬引擎下載失敗（HTTP " + response.status + "）");
		bytes = new Uint8Array(await response.arrayBuffer());
	}
	// 有些伺服器會先替瀏覽器解壓，所以看檔頭決定，不看副檔名。
	if (bytes[0] !== 31 || bytes[1] !== 139) return bytes;
	const plain = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
	return new Uint8Array(await new Response(plain).arrayBuffer());
}
` + code;

const check = process.argv.includes('--check'), problems = [];
const same = (name, test) => { try { if (!test(read(name))) problems.push(`${name} 和產生結果不同`); } catch (error) { problems.push(`${name}：${error.message}`); } };
if (check) {
  same('engine-slim.mjs', file => file.toString('utf8') === code);
  same(wasmFile, file => gunzipSync(file).equals(wasm)); // 壓縮結果會隨 zlib 版本變，只比內容
} else {
  writeFileSync(new URL('engine-slim.mjs', dir), code);
  writeFileSync(new URL(wasmFile, dir), gzipSync(wasm, {level: 9}));
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const glue = gzipSync(code, {level: 9}).length, body = read(wasmFile).length;
console.log(`膠水碼 ${Buffer.byteLength(code)} B（gzip ${glue} B）＋ ${wasmFile} ${body} B ＝ 下載約 ${glue + body} B`);
if (glue + body > 2_100_000) { console.error('超過 2.1 MB 上限'); process.exit(1); }
