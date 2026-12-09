(() => {
  const main = document.querySelector('main');
  if (!main) return;

  const languageNames = {
    systemverilog: 'SystemVerilog', bash: 'Shell 指令', powershell: 'PowerShell 指令',
    html: 'HTML', css: 'CSS', javascript: 'JavaScript', json: 'JSON', python: 'Python',
    http: 'HTTP 訊息', pseudocode: '虛擬碼', text: '文字輸出',
  };
  const keywords = new Set((
    'alias always always_comb always_ff always_latch and assert assign automatic before begin bind bit break byte case casex casez '
    + 'class clocking const constraint continue cover covergroup coverpoint cross default disable dist do else end endcase endclass '
    + 'endclocking endfunction endgenerate endgroup endinterface endmodule endpackage endprogram endproperty endsequence endtask enum '
    + 'event final for force foreach forever fork function generate genvar if iff import inout input inside int integer interface '
    + 'join join_any join_none local localparam logic longint mailbox matches modport module negedge new null or output package packed '
    + 'parameter posedge priority program property protected pure rand randc real realtime ref reg release repeat return sequence '
    + 'shortint signed solve static string struct super task this throughout time timeprecision timeunit type typedef union unique '
    + 'unique0 unsigned var virtual void wait while wire with within'
  ).split(' '));
  const systemVerilog = /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<string>"(?:\\[\s\S]|[^"\\\n])*")|(?<directive>`[A-Za-z_][\w$]*)|(?<system>\$[A-Za-z_][\w$]*)|(?<number>(?:\d[\d_]*)?'[sS]?[bBoOdDhH][\da-fA-FxXzZ?_]+|'[01xXzZ]|\b\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d[\d_]*)?(?:[fpnum]s|s)?\b)|(?<operator>\|->|\|=>|##|===|!==|==|!=|<=|>=|&&|\|\||::|->|\+:|-:)|(?<word>\\\S+|[A-Za-z_][\w$]*)/g;
  const shell = /(?<comment>(?<!\S)#[^\n]*)|(?<string>"(?:\\[\s\S]|[^"\\\n])*"|'[^']*')|(?<system>\$(?:\{[^}\n]+\}|[A-Za-z_]\w*))|(?<option>(?<!\S)(?:--?[\w][\w-]*|\+[\w][^\s"']*))|(?<command>\b(?:iverilog|vvp|verilator|git|make|python3?|py|curl|pip|cd)\b|(?<!\S)\.\/[\w./-]+)|(?<operator>&&|\|\||[|;])/g;

  const common = /(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<string>"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|`(?:\\[\s\S]|[^`\\])*`)|(?<number>\b(?:0x[\da-fA-F]+|\d+(?:\.\d+)?)\b)|(?<word>[A-Za-z_$][\w$]*)|(?<operator>=>|===|!==|==|!=|<=|>=|&&|\|\||\?\?)/g;
  const python = /(?<comment>#[^\n]*)|(?<string>"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*')|(?<number>\b(?:0x[\da-fA-F]+|\d+(?:\.\d+)?)\b)|(?<word>[A-Za-z_]\w*)|(?<operator>==|!=|<=|>=|->|:=)/g;
  const html = /(?<comment><!--[\s\S]*?-->)|(?<directive><!doctype\b|\{[%{]|[%}]\})|(?<keyword><\/?[A-Za-z][\w-]*)|(?<system>[\w:-]+(?=\s*=))|(?<string>"[^"]*"|'[^']*')|(?<operator>\/?>)/gi;
  const css = /(?<comment>\/\*[\s\S]*?\*\/)|(?<string>"[^"]*"|'[^']*')|(?<directive>-[\w-]+|@[\w-]+)|(?<system>[a-z][\w-]*(?=\s*:))|(?<number>#[\da-fA-F]{3,8}\b|(?:\b\d+(?:\.\d+)?|\.\d+)(?:%|px|rem|em|fr|vw|vh|s|ms)?)/g;
  const http = /(?<command>^(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|HTTP\/[.\d]+)\b)|(?<system>^[\w-]+(?=:))|(?<number>\b[1-5]\d\d\b)/gm;
  const words = {
    systemverilog: keywords,
    javascript: new Set('async await break case catch class const continue default delete else export extends false finally for function if import in let new null of return static super switch this throw true try typeof undefined var void while with yield'.split(' ')),
    json: new Set(['true','false','null']),
    python: new Set('and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None not or pass raise return True try while with yield'.split(' ')),
    pseudocode: new Set('for while if else return continue break'.split(' ')),
  };
  const syntax = {systemverilog:systemVerilog, bash:shell, powershell:shell, javascript:common, json:common, python, html, css, http, pseudocode:common};

  function highlight(code, source, language) {
    const rules = syntax[language];
    if (!rules || code.childElementCount) return;

    const parts = document.createDocumentFragment();
    let end = 0;
    for (const match of source.matchAll(rules)) {
      const [value] = match;
      let type = Object.keys(match.groups).find(key => match.groups[key] !== undefined);
      if (type === 'word') type = words[language]?.has(value) ? 'keyword' : '';
      if (!type) continue;

      parts.append(source.slice(end, match.index));
      const token = document.createElement('span');
      token.className = 'course-token-' + type;
      token.textContent = value;
      parts.append(token);
      end = match.index + value.length;
    }
    if (end) {
      parts.append(source.slice(end));
      code.replaceChildren(parts);
    }
  }

  async function copy(source, button) {
    try {
      await navigator.clipboard.writeText(source);
      return true;
    } catch {
      // The older browser copy path also works in some restricted preview contexts.
      const selection = document.getSelection();
      const previous = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
      const field = document.createElement('textarea');
      field.value = source;
      field.readOnly = true;
      field.className = 'course-copy-source';
      document.body.append(field);
      let copied = false;
      try {
        field.select();
        copied = document.execCommand('copy');
      } catch {
        // The toolbar will show the manual selection fallback.
      } finally {
        field.remove();
        button.focus({ preventScroll: true });
        if (previous) {
          selection.removeAllRanges();
          selection.addRange(previous);
        }
      }
      return copied;
    }
  }

  const wrapButtons = new Map();
  function updateWrap(pre) {
    const button = wrapButtons.get(pre);
    button.hidden = button.getAttribute('aria-pressed') !== 'true' && pre.scrollWidth <= pre.clientWidth + 1;
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(entries => {
    for (const {target} of entries) updateWrap(target);
  }) : null;

  for (const pre of main.querySelectorAll('pre[data-language]')) {
    const code = pre.querySelector(':scope > code');
    if (!code || pre.parentElement.classList.contains('course-code-frame')) continue;

    const source = code.textContent;
    const language = pre.dataset.language;
    highlight(code, source, language);
    if (!pre.hasAttribute('tabindex')) pre.tabIndex = 0;

    const frame = document.createElement('div');
    frame.className = 'course-code-frame';
    const toolbar = document.createElement('div');
    toolbar.className = 'course-code-toolbar';
    const label = document.createElement('div');
    label.className = 'course-code-label';
    const name = document.createElement('span');
    name.className = 'course-code-language';
    name.textContent = languageNames[language] || languageNames.text;
    label.append(name);
    const title = pre.getAttribute('aria-label');
    if (title) {
      const caption = document.createElement('span');
      caption.className = 'course-code-title';
      caption.textContent = title;
      label.append(caption);
    }

    const button = document.createElement('button');
    button.type = 'button';
    const idle = ['bash','powershell'].includes(language) ? '複製指令' : ['text','http'].includes(language) ? '複製文字' : '複製程式碼';
    button.textContent = idle;
    if (title) button.setAttribute('aria-label', idle + '：' + title);
    if (!title) pre.setAttribute('aria-label', name.textContent);

    const status = document.createElement('p');
    status.className = 'course-copy-status';
    status.setAttribute('role', 'status');
    const actions = document.createElement('div');
    actions.className = 'course-code-actions';
    const wrap = document.createElement('button');
    wrap.type = 'button';
    wrap.className = 'course-code-wrap';
    wrap.textContent = '自動換行';
    wrap.setAttribute('aria-pressed', 'false');
    wrap.addEventListener('click', () => {
      const pressed = wrap.getAttribute('aria-pressed') !== 'true';
      wrap.setAttribute('aria-pressed', String(pressed));
      frame.classList.toggle('course-code-wrapped', pressed);
    });
    actions.append(wrap, button);
    toolbar.append(label, actions);
    pre.before(frame);
    frame.append(toolbar, pre, status);
    wrapButtons.set(pre, wrap);
    updateWrap(pre);
    observer?.observe(pre);

    let reset;
    button.addEventListener('click', async () => {
      clearTimeout(reset);
      status.textContent = '';
      delete status.dataset.error;
      if (await copy(source, button)) {
        button.textContent = '已複製';
        status.textContent = '已複製到剪貼簿。';
        reset = setTimeout(() => {
          button.textContent = idle;
          status.textContent = '';
        }, 2200);
      } else {
        button.textContent = idle;
        status.dataset.error = 'true';
        status.textContent = '無法寫入剪貼簿，請選取這段程式碼後手動複製。';
        pre.focus();
      }
    });
  }
})();
