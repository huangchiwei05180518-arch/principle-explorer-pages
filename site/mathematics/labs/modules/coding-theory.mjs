const fiveBitCode = ['00000', '01101', '10110', '11011'];
const fiveBitColumns = ['110', '101', '100', '010', '001'];
const hammingColumns = [...fiveBitColumns, '011', '111'];

function bitLabels(length) {
  return Array.from({length}, (_, index) => `第 ${index + 1} 位`);
}

function positionsText(positions) {
  return positions.length ? positions.map(index => index + 1).join('、') : '無';
}

function differingPositions(left, right) {
  return [...left].flatMap((bit, index) => bit === right[index] ? [] : [index]);
}

function flip(word, mask) {
  return [...word].map((bit, index) => Number(bit) ^ ((mask >> index) & 1)).join('');
}

function checkGroups(columns) {
  return [0, 1, 2].map(row => columns.flatMap((column, index) => column[row] === '1' ? [index] : []));
}

function check(word, groups) {
  return groups.map(positions => {
    const values = positions.map(index => Number(word[index]));
    const ones = values.reduce((sum, bit) => sum + bit, 0);
    return {positions, values, ones, parity: ones % 2};
  });
}

function syndrome(checks) {
  return checks.map(entry => entry.parity).join('');
}

function checkTable(checks) {
  return {
    caption: '接收向量的三組偶同位檢查',
    headings: ['檢查位置', '收到的值', '奇偶檢查'],
    rows: checks.map(({positions, values, parity}) => [
      positionsText(positions),
      values.join(' '),
      parity ? '奇數 · 未通過' : '偶數 · 通過',
    ]),
  };
}

const fiveBitGroups = checkGroups(fiveBitColumns);
const hammingGroups = checkGroups(hammingColumns);
const hammingCode = Array.from({length: 128}, (_, word) => word.toString(2).padStart(7, '0'))
  .filter(word => syndrome(check(word, hammingGroups)) === '000');

const distanceLab = {
  slug: 'nearest-neighbor-recovery',
  title: '最近的碼字一定是原本送出的嗎？',
  summary: '改變翻轉位元，比較最近鄰唯一、平手與誤判的情形。',
  intro: [
    '漢明距離就是兩串位元逐格比對後，有幾格不同。最近鄰解碼選差最少的碼字，平手時則列出所有候選。',
    '這四個碼字彼此至少差三位。只翻一位時，原碼字最近。多翻一位，最近的碼字就可能變了。',
  ],
  unit: '/principle-explorer-pages/mathematics/units/hamming-distance-and-error-control/',
  related: [
    {href: '/principle-explorer-pages/mathematics/coding-theory/hamming-distance-and-nearest-neighbor/#nearest-neighbor', label: '回讀最近鄰解碼'},
    {href: '/principle-explorer-pages/mathematics/coding-theory/minimum-distance-and-error-guarantees/#correction', label: '回讀最小距離與更正保證'},
  ],
  keywords: ['漢明距離', 'Hamming 距離', '最近鄰', '碼本', '更正保證'],
  instructions: [
    '第 4 位已翻。再翻第 1 位，看看最近的是哪一個碼字。',
    '想找一次平手？改變翻轉的位置，盯著表裡最小的距離。',
  ],
  controls: [
    {id: 'sent', label: '原碼字', type: 'select', options: fiveBitCode.map(word => [word, word]), default: '00000'},
    {id: 'flips', label: '傳輸時翻轉的位元', type: 'bits', items: bitLabels(5), default: 8, help: '位置從左往右數，勾選的位元會由 0 變 1 或由 1 變 0。'},
  ],
  presets: [
    {label: '只翻第 4 位', values: {sent: '00000', flips: 8}},
    {label: '再翻第 1 位', values: {sent: '00000', flips: 9}},
    {label: '翻第 3、4、5 位', values: {sent: '00000', flips: 28}},
  ],
  evaluate({sent, flips}) {
    const received = flip(sent, flips);
    const entries = fiveBitCode.map(word => ({word, positions: differingPositions(received, word)}));
    const nearestDistance = Math.min(...entries.map(entry => entry.positions.length));
    const nearest = entries.filter(entry => entry.positions.length === nearestDistance);
    const decoded = nearest[0].word;
    const tied = nearest.length > 1;
    const original = decoded === sent;
    const correct = tied ? 'tie' : original ? 'original' : 'other';
    let explanation = '本碼的最小距離是 3，所以可以保證更正一位。翻轉兩位以上時，要看這次的接收字串落得離哪個碼字最近。';
    if (tied) {
      explanation = `${nearest.map(entry => entry.word).join('、')} 都離接收字串 ${nearestDistance} 位。本實驗採用的規則會回報平手。`;
    } else if (!original) {
      const fromOriginal = differingPositions(received, sent).length;
      explanation = `接收字串離原碼字 ${fromOriginal} 位，離 ${decoded} 只有 ${nearestDistance} 位。這次唯一最近的候選是 ${decoded}，所以最近鄰規則輸出它。`;
    }
    return {
      prompt: '按最近鄰規則，這次會得到什麼結果？',
      choices: [
        ['original', '唯一最近的候選是原碼字'],
        ['other', '唯一最近的候選是另一個碼字'],
        ['tie', '有多個最近候選，回報平手'],
      ],
      correct,
      hint: '把收到的字串和四個候選逐格比對。找最小的差異位數，再檢查有幾個候選達到它。',
      outcome: tied
        ? `有 ${nearest.length} 個候選同樣近，最小距離是 ${nearestDistance}。`
        : `唯一最近的碼字是 ${decoded}。${original ? '它就是原碼字。' : '它和原碼字不同。'}`,
      explanation,
      context: `送出 ${sent}，收到 ${received}。`,
      setup: `送出 ${sent} · 翻轉位置 ${positionsText(differingPositions(sent, received))}`,
      facts: [['只驗碼本', nearestDistance === 0 ? '收到的是合法碼字，通過' : '收到的字串不在碼本，會報錯']],
      tables: [{
        caption: `每個碼字與接收字串 ${received} 的比較`,
        headings: ['碼字', '距離（位）', '相異位置'],
        rows: entries.map(({word, positions}) => [word, positions.length, positionsText(positions)]),
      }],
    };
  },
  takeaway: {
    prompt: '在「再翻第 1 位」的設定中，只驗碼本會報錯。為什麼最近鄰還是會輸出一個錯的碼字？',
    answer: '收到 10010，這條字串不在碼本，所以成員檢查會報錯。它離 10110 只差一位，離原碼字 00000 差兩位。最近鄰因此輸出 10110。最小距離 3 保證偵測兩位錯誤，保證更正的範圍則是一位。',
  },
  sources: [
    {label: 'Raymond Hill，《A First Course in Coding Theory》第 1 章，印刷頁 3–8', note: '例 1.5 的五位元碼本，以及定理 1.9、推論 1.10 的偵錯與更正界線。翻轉設定與比較表為本站編寫。'},
  ],
};

const encodeLab = {
  slug: 'encode-and-check',
  title: '用同一組規則編碼和驗碼',
  summary: '從生成矩陣取得碼字，再找出哪些位元變動連同位檢查都看不出來。',
  intro: [
    '前兩位是原訊息，後三位是檢查位。接收端按表中的三組位置數 1，各組都是偶數才通過。',
    '生成矩陣的兩列是 10110 和 01101。訊息每出現一個 1，就選入相應的列。兩列都選時逐位 XOR，同值變 0，不同變 1。',
  ],
  unit: '/principle-explorer-pages/mathematics/units/parity-checks-and-syndromes/',
  related: [
    {href: '/principle-explorer-pages/mathematics/coding-theory/parity-check-matrices/#five-bit-checks', label: '回讀五位元碼的三組檢查'},
    {href: '/principle-explorer-pages/mathematics/coding-theory/binary-linear-codes-and-generator-matrix/#generator-matrix', label: '回讀生成矩陣與 XOR'},
  ],
  keywords: ['生成矩陣', '同位檢查矩陣', '奇偶檢查', 'XOR', '二元線性碼'],
  instructions: [
    '先翻第 2 位，看哪幾組檢查變奇數。',
    '再翻第 3、5 位，看看檢查結果和訊息各自變成什麼。',
  ],
  controls: [
    {id: 'message', label: '訊息位元', type: 'select', options: ['00', '01', '10', '11'].map(word => [word, word]), default: '10'},
    {id: 'flips', label: '傳輸時翻轉的位元', type: 'bits', items: bitLabels(5), default: 0, help: '位置從左往右數。'},
  ],
  presets: [
    {label: '無翻轉', values: {flips: 0}},
    {label: '翻第 2 位', values: {flips: 2}},
    {label: '翻第 2、3、5 位', values: {flips: 22}},
  ],
  evaluate({message, flips}) {
    const rows = ['10110', '01101'];
    const activeRows = rows.filter((_, index) => message[index] === '1');
    const sent = [...'00000'].map((_, index) => activeRows.reduce((bit, row) => bit ^ Number(row[index]), 0)).join('');
    const received = flip(sent, flips);
    const checks = check(received, fiveBitGroups);
    const failed = checks.flatMap((entry, index) => entry.parity ? [index] : []);
    const correct = failed.length ? 'reject' : sent === received ? 'same' : 'different';
    let outcome = '三組檢查全數通過，收到的是原碼字。';
    let explanation = '生成矩陣的兩條橫列各自通過三組檢查。把它們逐位 XOR 時，每組的奇偶性也做 XOR，0 和 0 合在一起依然通過。';
    if (correct === 'reject') {
      outcome = `第 ${positionsText(failed)} 組未通過，收到的字串不在碼本。`;
      explanation = '一組讀到奇數個 1 時，足以判定接收字不符合這個碼的生成規則。觀察表格，找出哪些檢查組碰到了奇數個翻轉位元。';
    } else if (correct === 'different') {
      outcome = `三組檢查全數通過。前兩位從 ${message} 變成 ${received.slice(0, 2)}，收到的是另一個合法碼字。`;
      explanation = '這次每組檢查都包含偶數個被翻轉的位元，所以原本的偶同位結果沒有改變。收到的前兩位及後三位恰好共同符合另一個訊息的編碼規則。';
    }
    return {
      prompt: '收到的字串會通過驗碼嗎？',
      choices: [
        ['same', '全過，仍是原碼字'],
        ['different', '全過，變成另一個合法碼字'],
        ['reject', '至少一組未通過，收到的字串不在碼本'],
      ],
      correct,
      hint: '找每組裡有幾個 1。三組都通過時，再比較收到的前兩位和原訊息。',
      outcome,
      explanation,
      context: `訊息 ${message} 編成 ${sent}，收到 ${received}。`,
      setup: `訊息 ${message} · 翻轉位置 ${positionsText(differingPositions(sent, received))}`,
      facts: [
        ['選入 XOR 的橫列', activeRows.join('、') || '無，送出 00000'],
        ['檢查圖樣', syndrome(checks)],
      ],
      tables: [checkTable(checks)],
    };
  },
  takeaway: {
    prompt: '兩次都翻到了第 2 位。請用三組的檢查位置，解釋只翻第 2 位會報錯，翻第 2、3、5 位卻會通過。',
    answer: '只翻第 2 位時，第一、三組都改了一位，各由偶數個 1 變成奇數個。再翻第 3 位和第 5 位，第一組受到第 2、3 位兩次翻轉，第三組受到第 2、5 位兩次翻轉。每組同位結果都恢復成偶數，第二組自始未受影響。',
  },
  sources: [
    {label: 'Raymond Hill，《A First Course in Coding Theory》第 5–7 章', note: '印刷頁 50–51、55 的系統形與編碼，第 6 章習題 6.1 的線性碼操作，以及印刷頁 70–71 定理 7.6 的同位檢查矩陣。使用本站現有的五位元碼順序，改為比較多組翻轉的影響。'},
    {label: 'IIIT Hyderabad Virtual Labs，Generator Matrix', href: 'https://ecc-iiith.vlabs.ac.in/exp/generator-matrix/index.html', note: '參考把編碼、生成碼本和同位檢查放在同一實驗的設計。'},
  ],
};

const hammingLab = {
  slug: 'hamming-miscorrection',
  title: '為什麼檢查全過，資料還是錯的？',
  summary: '讓 Hamming 解碼器遇到一位、兩位與三位翻轉，追蹤它做出的決定。',
  intro: [
    '每一位經過的同位檢查都不同。只翻一位時，三組的奇偶結果（症候）就能指出它。',
    '翻兩位後，合在一起的症候可能和另一個單錯一樣。比對解碼結果和原碼字，就能拆穿這次誤判。',
  ],
  unit: '/principle-explorer-pages/mathematics/units/hamming-codes-and-bounds/',
  related: [
    {href: '/principle-explorer-pages/mathematics/coding-theory/binary-hamming-codes/#column-order', label: '回讀這組 Hamming 碼的實際欄序'},
    {href: '/principle-explorer-pages/mathematics/coding-theory/single-error-syndrome-decoding/#columns', label: '回讀為什麼單錯症候對應一欄'},
  ],
  keywords: ['Hamming 碼', '漢明碼', '症候', '單錯更正', '雙錯', '誤更正', 'Python'],
  instructions: [
    '第 5 位已翻。再按第 2 位，看看解碼器會翻回哪一格。',
    '再按第 3 位。為什麼這次三組都查不出錯？',
  ],
  controls: [
    {id: 'sent', label: '原碼字', type: 'select', options: hammingCode.map(word => [word, word]), default: '1011000'},
    {id: 'flips', label: '傳輸時翻轉的位元', type: 'bits', items: bitLabels(7), default: 16, help: '位置從左往右數。每個選擇都只改動這次的接收向量。'},
  ],
  presets: [
    {label: '只翻第 5 位', values: {flips: 16}},
    {label: '翻第 2、5 位', values: {flips: 18}},
    {label: '翻第 2、3、5 位', values: {flips: 22}},
  ],
  evaluate({sent, flips}) {
    const received = flip(sent, flips);
    const checks = check(received, hammingGroups);
    const pattern = syndrome(checks);
    const position = hammingColumns.indexOf(pattern);
    const decoded = position >= 0 ? flip(received, 1 << position) : received;
    const errors = differingPositions(sent, received);
    const remaining = differingPositions(sent, decoded);
    const action = position < 0 ? '解碼器保留接收字串' : `解碼器翻第 ${position + 1} 位`;
    const comparison = remaining.length ? '和原碼字不同' : '和原碼字相同';
    let explanation = pattern === '000'
      ? '三組檢查都為 0，收到的是合法碼字。只看這三組檢查，接收端只能驗證合法性。'
      : `症候 ${pattern} 恰好等於第 ${position + 1} 欄。翻這一位會再改一次同樣的檢查，使全部結果成為 000。`;
    if (errors.length === 2) {
      explanation += ` 這次第 ${positionsText(errors)} 位都出錯。兩欄不同且非零，XOR 後得到的圖樣也非零，和原來兩欄都不同。欄表包含七種非零圖樣，所以單錯規則一定會翻第三個位置。`;
    }
    return {
      hamming: {sent, received, decoded, syndrome: pattern, changed: flips, correction: position < 0 ? null : position + 1},
      prompt: '按單錯解碼的規則，解碼器接下來會做什麼？',
      choices: [['keep', '保留收到的字串'], ...bitLabels(7).map((label, index) => [String(index + 1), `翻${label}`])],
      correct: position < 0 ? 'keep' : String(position + 1),
      hint: '依三組的順序寫出 0 或 1。三位圖樣全零時保留，非零時用上面的欄序查它對應的位置。',
      outcome: `${action}，輸出 ${decoded}，${comparison}。`,
      explanation,
      context: `送出 ${sent}，收到 ${received}。`,
      setup: `送出 ${sent} · 翻轉位置 ${positionsText(errors)}`,
      facts: [
        ['接收症候', pattern],
        ['解碼後症候', syndrome(check(decoded, hammingGroups))],
        ['解碼後仍與原碼字不同的位置', positionsText(remaining)],
      ],
      tables: [checkTable(checks)],
    };
  },
  takeaway: {
    prompt: '固定原碼字時，為什麼「只翻第 3 位」和「翻第 2、5 位」都會讓解碼器翻第 3 位？',
    answer: '第 2 欄 101 與第 5 欄 001 做 XOR，得到 100，恰好是第 3 欄。兩種情況的症候相同，所以解碼器做同一個動作。只翻第 3 位時會還原原碼字，翻第 2、5 位時會得出另一個合法碼字。',
  },
  sources: [
    {label: 'Raymond Hill，《A First Course in Coding Theory》第 8 章，印刷頁 81–84、93', note: '定理 8.2 前後的二元 Hamming 碼建構與症候解碼，習題 8.1 比較單錯與多錯。本站使用［7,4］碼的既有欄序及自行設計的翻轉設定。'},
    {label: 'IIIT Hyderabad Virtual Labs，Hamming Codes', href: 'https://virtual-labs.github.io/exp-hamming-codes-iiith/procedure.html', note: '參考逐位翻轉和提交的操作，本站另加入多位錯誤的實驗。'},
    {label: 'MIT 6.02，Problem Set 2，Python Task #2', href: 'https://ocw.mit.edu/courses/6-02-introduction-to-eecs-ii-digital-communication-systems-fall-2012/e152b00717ecd56108896ad71c310c29_MIT6_02F12_ps2.pdf#page=7', note: '參考無錯與所有單錯位置的測試設計。函式介面、資料和多錯對照為本站編寫。'},
  ],
};

const evaluationPoints = [0, 1, 2, 3];

function evaluateLine(intercept, slope) {
  return evaluationPoints.map(x => (intercept + slope * x) % 5);
}

const fixedRsWord = evaluateLine(1, 2);
const rsCode = Array.from({length: 25}, (_, index) => {
  const intercept = Math.floor(index / 5);
  const slope = index % 5;
  return {name: `${intercept} + ${slope}x`, word: evaluateLine(intercept, slope)};
});

const rsLab = {
  slug: 'reed-solomon-recovery',
  title: '兩格消失和一格錯誤，哪個能救？',
  summary: '控制擦除、錯值與容許範圍，觀察 Reed–Solomon 何時能唯一還原。',
  intro: [
    '訊息是 f(x) = 1 + 2x 的兩個係數。模 5 取值後，送出四格 1、3、0、2。任意兩個正確取值就能定出原式。',
    '問號標出擦除的位置。錯值沒有標記，接收端只知道最多可以有幾格錯；它會用剩下的值篩選候選。',
  ],
  unit: '/principle-explorer-pages/mathematics/units/reed-solomon-codes/',
  related: [
    {href: '/principle-explorer-pages/mathematics/coding-theory/reed-solomon-evaluation/#evaluation', label: '回讀用有限體取值編碼'},
    {href: '/principle-explorer-pages/mathematics/coding-theory/reed-solomon-errors-and-erasures/#uniqueness-bound', label: '回讀擦除與未知錯誤的判準'},
  ],
  keywords: ['Reed–Solomon', 'Reed-Solomon', 'RS 碼', '擦除', '有限體', '插值', '更正半徑'],
  instructions: [
    '把「兩格擦除」換成「一格錯值」，看兩次各剩幾個候選。',
    '再比較「一擦除，無錯值」和「一擦除，一錯值」，找出答案何時不只一個。',
  ],
  controls: [
    {id: 'erasures', label: '擦除位置', type: 'bits', items: evaluationPoints.map(x => `x = ${x}`), default: 10, help: '選到的格顯示問號，候選比對時略過。'},
    {id: 'mistakes', label: '錯值位置', type: 'bits', items: evaluationPoints.map(x => `x = ${x}`), default: 0, help: '選到的值加 1 取模 5，同時擦除的格只保留問號。'},
    {id: 'budget', label: '解碼時最多容許幾格錯值', type: 'select', options: [[0, '0 格'], [1, '1 格'], [2, '2 格']], default: 0},
  ],
  presets: [
    {label: '兩格擦除', values: {erasures: 10, mistakes: 0, budget: 0}},
    {label: '一格錯值', values: {erasures: 0, mistakes: 2, budget: 1}},
    {label: '一擦除，無錯值', values: {erasures: 8, mistakes: 0, budget: 1}},
    {label: '一擦除，一錯值', values: {erasures: 8, mistakes: 4, budget: 1}},
  ],
  evaluate({erasures, mistakes, budget}) {
    const received = fixedRsWord.map((value, index) => erasures & (1 << index) ? null : (value + ((mistakes >> index) & 1)) % 5);
    const countDisagreements = word => received.filter((value, index) => value !== null && value !== word[index]).length;
    const s = received.filter(value => value === null).length;
    const actual = countDisagreements(fixedRsWord);
    const candidateList = rsCode.map(({name, word}) => ({name, word, differences: countDisagreements(word)}))
      .filter(entry => entry.differences <= budget);
    const count = candidateList.length;
    const bound = 2 * budget + s;
    const joined = received.map(value => value ?? '?').join('、');
    const correct = count === 0 ? 'none' : count === 1 ? 'one' : 'multiple';
    let explanation = '';
    if (bound < 3) {
      explanation = `2 × ${budget} + ${s} = ${bound} < 3，這組上限下不能有兩個合格候選。${actual <= budget ? '實際錯值在容許範圍內，原式就是唯一解。' : '實際錯值超過容許範圍，原式已被排除。'}`;
    } else {
      explanation = `2 × ${budget} + ${s} = ${bound}，已超過可保證唯一的範圍。${count === 1 ? '這次恰好仍只有一個候選。' : '這次要逐格核對來確定候選數。'}`;
    }
    const tables = [{
      caption: '送出的值與實際收到的值',
      headings: ['取值位置 x', '送出', '收到'],
      rows: evaluationPoints.map((x, index) => [x, fixedRsWord[index], received[index] ?? '？擦除']),
    }];
    if (count) {
      tables.push({
        caption: count <= 6 ? '所有合格候選' : `前 6 個合格候選，共 ${count} 個`,
        headings: ['候選 f(x)', '在 x = 0、1、2、3 的值', '未擦除位置的差異數'],
        rows: candidateList.slice(0, 6).map(({name, word, differences}) => [name, word.join('、'), differences]),
      });
    }
    return {
      prompt: '依現在容許的錯值數，有多少候選可以解釋收到的符號？',
      choices: [['none', '沒有合格候選'], ['one', '只有一個合格候選'], ['multiple', '有多個合格候選']],
      correct,
      hint: '只比對還有值的格。候選可以和這些格不同，但差異位數不能超過設定的上限。',
      outcome: `找到 ${count} 個合格候選。${actual <= budget ? '原式符合目前的容許設定。' : '原式的差異格數超過目前的上限。'}`,
      explanation,
      context: `在 x = 0、1、2、3 依序收到 ${joined}。問號表示擦除。`,
      setup: `收到 ${joined} · 容許錯值 ${budget} 格`,
      facts: [
        ['擦除格數 s', String(s)],
        ['容許錯值 e', String(budget)],
        ['實際改值且未擦除的格數', String(actual)],
        ['2e + s', String(bound)],
      ],
      tables,
    };
  },
  takeaway: {
    prompt: '容許一格錯值又擦除一格時，為什麼有時會找到多個候選，有時仍可找出唯一候選？',
    answer: '兩個候選最多可能差三格，已經可以是兩個不同碼字。如果留下的三點剛好落在同一條模 5 的直線上，任兩點已經固定同一個答案，所以只得到一個候選。若留下的三點分別能配成不同的式子，這些式子各只和一格不合，都可能通過。',
  },
  sources: [
    {label: 'Raymond Hill，《A First Course in Coding Theory》第 3 章，印刷頁 31–36', note: '模質數的有限體運算。採用本站課文的模 5 算例。'},
    {label: 'CMU《Introduction to Coding Theory》，Notes 6，Definition 1、Theorem 2', href: 'https://www.cs.cmu.edu/~venkatg/teaching/codingtheory/notes/notes6.pdf', note: 'Reed–Solomon 的取值編碼和距離。'},
    {label: 'CMU《Introduction to Coding Theory》，Notes 7，§§3.2–3.3、§5.2', href: 'https://www.cs.cmu.edu/~venkatg/teaching/codingtheory/notes/notes7.pdf#page=5', note: '參考用保留點插值及錯誤與擦除的可解範圍。本頁用 25 個小例候選直接核對。'},
  ],
};

export const labs = [distanceLab, encodeLab, hammingLab, rsLab];
