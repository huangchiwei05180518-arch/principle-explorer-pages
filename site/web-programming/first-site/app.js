(()=>{'use strict';const $=id=>document.getElementById(id);const initial='<!doctype html>\n<html lang="zh-Hant">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width,initial-scale=1">\n  <title>活動頁</title>\n</head>\n<body>\n  <h1>週末觀星</h1>\n  <p>星期六晚上七點，一起找北極星。</p>\n</body>\n</html>';const key='principle-web-first-site-v1';
let restored=false,dirty=false,storageFailed=false;
const warning=document.createElement('p');warning.id='save-warning';warning.setAttribute('role','alert');$('feedback').before(warning);
function saveWarning(failed){storageFailed=failed;warning.textContent=failed?'此瀏覽器無法保存草稿，預覽仍可使用。離開前請下載；尚未保存的修改不會被當成已儲存。':'';}
try{const saved=localStorage.getItem(key);$('code').value=saved===null?initial:saved;restored=saved!==null;}catch{$('code').value=initial;saveWarning(true);}
// A disconnected template has inert contents. Never insert its original nodes into a document.
// Construct only a small HTML teaching allowlist; never preserve URL-loading attributes.
function parse(){const t=document.createElement('template');t.innerHTML=$('code').value;return t.content;}
function title(d){return d.querySelector('title')?.textContent||'';}
function safeMarkup(d){const allowed=new Set(['H1','H2','H3','H4','H5','H6','P','STRONG','EM','UL','OL','LI','A','MAIN','SECTION','ARTICLE','HEADER','FOOTER','NAV','DIV','SPAN','BR','HR','PRE','CODE','BLOCKQUOTE']);const out=document.createElement('div');function copy(n,parent){if(n.nodeType===3){parent.append(document.createTextNode(n.textContent));return;}if(n.nodeType!==1||!allowed.has(n.tagName))return;const e=document.createElement(n.tagName.toLowerCase());if(n.hasAttribute('id'))e.id=n.id;if(n.tagName==='A'){const h=n.getAttribute('href')||'';if(/^#[A-Za-z][A-Za-z0-9_-]*$/.test(h))e.setAttribute('href',h);}parent.append(e);for(const child of n.childNodes)copy(child,e);}for(const n of d.childNodes)copy(n,out);return out.innerHTML;}
function preview(){const d=parse();$('preview-title').textContent=title(d)||'未設定';const csp="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; form-action 'none'; base-uri 'none'\">";$('preview').srcdoc='<!doctype html><html><head>'+csp+'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+safeMarkup(d)+'</body></html>';try{localStorage.setItem(key,$('code').value);dirty=false;saveWarning(false);}catch{dirty=true;saveWarning(true);}}
$('code').addEventListener('input',()=>{dirty=true;$('feedback').textContent='程式碼已變更，請重新檢查三項任務。';});
$('run').onclick=()=>{preview();$('feedback').textContent='預覽已更新。請觀察標題、清單與報名入口。';};
// Check actual supported text, not an aria-label or whitespace-only anchor.
// Styles are not supported by this teaching preview; hidden source text must not
// earn a pass merely because the preview sanitizer strips its hiding attribute.
function hasVisibleText(element, skipNestedLists = false){
 const textTags=new Set(['H1','H2','H3','H4','H5','H6','P','STRONG','EM','UL','OL','LI','A','MAIN','SECTION','ARTICLE','HEADER','FOOTER','NAV','DIV','SPAN','PRE','CODE','BLOCKQUOTE']);
 function hidden(el){const st=el.style;return el.hasAttribute('hidden')||el.getAttribute('aria-hidden')==='true'||st?.display==='none'||['hidden','collapse'].includes(st?.visibility)||st?.opacity!==''&&Number(st?.opacity)===0||/^0(?:px|em|rem|%)?$/.test(st?.fontSize||'')||st?.color==='transparent'||/rgba\([^)]*,\s*0\s*\)/.test(st?.color||'')||parseFloat(st?.textIndent)<=-1000||/^rect\(0(?:px)?,?\s*0(?:px)?,?\s*0(?:px)?,?\s*0(?:px)?\)$/.test(st?.clip||'')||/^inset\(50%\)$/.test(st?.clipPath||'');}
 for(let el=element;el&&el.nodeType===1;el=el.parentElement)if(hidden(el))return false;
 function text(node){if(node.nodeType===3)return node.textContent;if(node.nodeType!==1||hidden(node)||!textTags.has(node.tagName))return '';if(skipNestedLists&&['UL','OL'].includes(node.tagName))return '';return [...node.childNodes].map(text).join('');}
 return text(element).replace(/[\s\u200B-\u200D\u2060\uFEFF]/g,'').length>0;
}
function hasPackingList(d){
 return [...d.querySelectorAll('ul, ol')].some(list => {
  const items = [...list.children].filter(el => el.tagName === 'LI' && hasVisibleText(el, true));
  return items.length >= 2;
 });
}
$('check').onclick = () => {
 const d = parse();
 const links = [...d.querySelectorAll('a[href="#signup"]')];
 const linkedHeading = d.querySelectorAll('[id="signup"]').length === 1 && d.querySelector('h2#signup');
 const tests = [
  [title(d) === '我的觀星活動' && d.querySelector('h1')?.textContent.trim() === '週末觀星', '分頁與頁內標題各在指定位置'],
  [hasPackingList(d), '同一份攜帶清單裡，至少有兩項各自寫了看得見的物品名稱'],
  [linkedHeading && links.some(link => hasVisibleText(link)), '報名連結有可見文字，並連到唯一的報名章節']
 ];
 $('feedback').replaceChildren(...tests.map(([ok, label]) => {
  const p = document.createElement('p');
  p.textContent = (ok ? '✓ ' : '尚需調整：') + label;
  return p;
 }));
 preview();
};
$('reset').onclick=()=>{if(confirm('重設會取代目前程式碼。已下載的檔案不受影響。要重設嗎？')){$('code').value=initial;preview();$('feedback').textContent='已重設為起始範例。';}};
$('download').onclick=()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([$('code').value],{type:'text/html;charset=utf-8'}));a.href=url;a.download='index.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('prompt').textContent+'\n'+$('code').value);$('copy-status').textContent='已複製，可貼到你選用的 AI 工具。';}catch{$('copy-status').textContent='瀏覽器未允許剪貼簿存取，請選取上方提示和程式碼手動複製。';}};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});preview();if(restored)$('feedback').textContent='已還原此瀏覽器保存的程式碼。';})();
