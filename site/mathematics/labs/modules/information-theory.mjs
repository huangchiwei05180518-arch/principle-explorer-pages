const symbols = ['A', 'B', 'C', 'D'];
const flipProbability = 'https://video.ocw.nycu.edu.tw/pub/inft072/handout/Chapter%204.pdf';

function entropy(probabilities) {
  return probabilities.reduce((total, p) => p > 0 ? total - p * Math.log2(p) : total, 0);
}

function binaryEntropy(p) {
  return entropy([p, 1 - p]);
}

export function huffman(weights) {
  const queue = weights.map((weight, index) => ({ weight, order: index, name: symbols[index], index }));
  const merges = [];
  const codes = [];
  while (queue.length > 1) {
    queue.sort((a, b) => a.weight - b.weight || a.order - b.order);
    const [left, right] = queue.splice(0, 2);
    const name = `${left.name}${right.name}`;
    const weight = left.weight + right.weight;
    merges.push([merges.length + 1, `${left.name}（${left.weight}）`, `${right.name}（${right.weight}）`, `${name}（${weight}）`]);
    queue.push({ left, right, weight, name, order: symbols.length + merges.length - 1 });
  }
  function visit(node, prefix) {
    if (node.index !== undefined) {
      codes[node.index] = prefix;
      return;
    }
    visit(node.left, prefix + '0');
    visit(node.right, prefix + '1');
  }
  visit(queue[0], '');
  return { codes, merges, total: queue[0].weight };
}

const fixed = value => value.toFixed(3);
const bit = value => `${fixed(value)} bit`;

function codeTree(codes) {
  const leaves = codes.map((code, index) => ({ code, symbol: symbols[index] }))
    .sort((a, b) => a.code.localeCompare(b.code));
  const points = [];
  const segments = [];
  function addNode(branch, prefix, start) {
    const position = [start + (branch.length - 1) / 2, -prefix.length];
    if (branch.length === 1 && branch[0].code === prefix) {
      const { symbol, code } = branch[0];
      points.push({ x: position[0], y: position[1], label: `${symbol} · ${code}`, tone: symbol === 'A' ? 'accent' : 'primary' });
    } else {
      const left = branch.filter(leaf => leaf.code[prefix.length] === '0');
      const right = branch.slice(left.length);
      segments.push({ from: position, to: addNode(left, prefix + '0', start), tone: 'muted' });
      segments.push({ from: position, to: addNode(right, prefix + '1', start + left.length), tone: 'muted' });
    }
    return position;
  }
  addNode(leaves, '', 0);
  return {
    kind: 'xy', title: '四個符號的 Huffman 碼樹', hideGrid: true,
    description: '從頂端往下，左枝讀 0、右枝讀 1。橘色的 A 會隨權重換位置。',
    range: [-0.45, 3.45, -3.25, 0.38], points, segments,
  };
}

const weigh = (name, value) => ({
  id: name, label: `${name} 的權重`, type: 'range', default: value, min: 1, max: 12, step: 1,
});

export function bsc(inputPercent, flipPercent) {
  const q = inputPercent / 100;
  const e = flipPercent / 100;
  const y = (flipPercent * (100 - inputPercent) + (100 - flipPercent) * inputPercent) / 10000;
  const conditional = binaryEntropy(e);
  const output = binaryEntropy(y);
  return { q, e, y, conditional, output, information: Math.max(0, output - conditional), capacity: 1 - conditional };
}

export const labs = [{
  slug: 'huffman-weight-experiment',
  title: '改變符號機率，Huffman 平均碼長怎麼變？',
  summary: '讓 A 更常出現，看它的碼字會不會變短。',
  intro: [
    'Huffman 編碼每次合併目前權重最小的兩個節點。從根走到符號，沿途的 0 和 1 就是碼字。',
    '權重除以總和就是機率。同權重時先取較早建立的節點。固定碼每個符號都用 2 bit，這裡假設收發兩端已知道碼表。',
  ],
  unit: '/principle-explorer-pages/mathematics/units/advanced-lossless-information-unit/',
  related: [{ href: '/principle-explorer-pages/mathematics/information-theory/huffman-and-block-coding/#huffman-steps', label: '從合併紀錄讀回 Huffman 碼字' }],
  keywords: ['Huffman Lab', '霍夫曼', '前綴碼', '平均碼長', '無失真壓縮'],
  instructions: [
    '把 A 的權重從 1 拉到 7，看橘色的 A 離根近了幾步。',
    '把 A 調回 1，比一比兩次的平均碼長。',
  ],
  controls: symbols.map(name => weigh(name, 1)),
  presets: [
    { label: '四個一樣常見', values: { A: 1, B: 1, C: 1, D: 1 } },
    { label: 'A 最常見', values: { A: 7, B: 1, C: 1, D: 1 } },
    { label: 'A 稍常見', values: { A: 2, B: 1, C: 1, D: 1 } },
  ],
  evaluate(values) {
    const weights = symbols.map(name => values[name]);
    const { codes, merges, total } = huffman(weights);
    const weightedBits = weights.reduce((sum, weight, index) => sum + weight * codes[index].length, 0);
    const average = weightedBits / total;
    const probabilities = weights.map(weight => weight / total);
    const result = weightedBits < 2 * total ? 'shorter' : 'equal';
    return {
      context: `固定碼用 2 bit／符號。A 現在出現 ${(100 * probabilities[0]).toFixed(1)}%。`,
      prompt: '換成 Huffman 碼後，平均每個符號會用多少位元？',
      choices: [['shorter', '少於 2 bit'], ['equal', '等於 2 bit'], ['longer', '多於 2 bit']],
      correct: result,
      hint: '先加總兩個最小的權重，再和其他權重比較。',
      outcome: `平均 ${bit(average)}／符號。A 用 ${codes[0].length} bit。`,
      explanation: `各符號的碼長乘上權重再相加，得到 ${weightedBits}，除以總權重 ${total}，就是平均 ${fixed(average)} bit／符號。固定 2 bit 本身也是前綴碼，所以最短的平均碼長不會超過 2 bit。`,
      facts: [['固定碼', '2 bit／符號'], ['來源熵（理論下界）', `${bit(entropy(probabilities))}／符號`]],
      plots: [codeTree(codes)],
      tables: [
        { caption: '這次得到的碼表', headings: ['符號', '機率', '碼字', '碼長'], rows: symbols.map((name, index) => [name, `${weights[index]}／${total}`, codes[index], codes[index].length]) },
        { caption: '依權重合併的順序', headings: ['步驟', '分支 0', '分支 1', '合成節點'], rows: merges },
      ],
      setup: `A、B、C、D 權重 ${weights.join('、')}`,
    };
  },
  takeaway: {
    prompt: 'A 變短時有些碼字變長了，平均為什麼還是變短？',
    answer: 'A 佔 7／10 的機率，而且少用 1 bit。其他符號出現得少，增加的位元加權後比 A 省下的少。',
  },
  sources: [
    { label: '陳伯寧《資訊理論》第 3 章 §3.3.3(A)，印刷 I:3-63–70', href: 'https://video.ocw.nycu.edu.tw/pub/inft072/handout/Chapter%203.pdf#page=64', note: '最佳前綴碼、逐次合併及同權重選擇。本 Lab 的四符號資料由本站編寫。' },
    { label: 'MIT 6.02 Problem Set 1，Python Task 1', href: 'https://ocw.mit.edu/courses/6-02-introduction-to-eecs-ii-digital-communication-systems-fall-2012/ade7157c7f80238dececc3788d97c147_MIT6_02F12_ps1.pdf#page=6', note: '參考由符號機率核對各符號碼長的作業形式。' },
  ],
}, {
  slug: 'binary-channel-input-experiment',
  title: '同一條二元通道，換輸入會改變什麼？',
  summary: '先保持翻轉率，改變送出 1 的比例。看互資訊會不會跟著變。',
  intro: [
    '二元對稱通道用同樣的機率翻轉 0 和 1。互資訊量的是收到結果後，平均能知道多少關於輸入的資訊。',
    '圖上的點代表目前的輸入比例。虛線是這個翻轉率能達到的最大互資訊，也就是容量。',
  ],
  unit: '/principle-explorer-pages/mathematics/units/discrete-channels-and-capacity/',
  related: [{ href: '/principle-explorer-pages/mathematics/information-theory/binary-symmetric-channel-capacity/#binary-symmetric-channel', label: '二元對稱通道的互資訊與容量' }],
  keywords: ['BSC Lab', '二元對稱通道', '通道容量', '互資訊', '翻轉機率'],
  instructions: [
    '把送出 1 的機率拉到 10%，看圖上的點離容量線多遠。',
    '接著試試「一半機會翻轉」和「每次都翻轉」。',
  ],
  controls: [
    { id: 'sent', label: '送出 1 的機率（%）', type: 'range', default: 50, min: 0, max: 100, step: 5 },
    { id: 'flipped', label: '通道翻轉率（%）', type: 'range', default: 10, min: 0, max: 100, step: 5 },
  ],
  presets: [
    { label: '10% 翻轉、均勻輸入', values: { sent: 50, flipped: 10 } },
    { label: '同一通道、偏向送 0', values: { sent: 10, flipped: 10 } },
    { label: '一半機會翻轉', values: { sent: 50, flipped: 50 } },
    { label: '每次都翻轉', values: { sent: 50, flipped: 100 } },
  ],
  evaluate({sent, flipped}) {
    const result = bsc(sent, flipped);
    const { y, conditional, output, information, capacity } = result;
    const choice = flipped === 50 ? 'zero' : sent === 50 ? 'equal' : 'below';
    const curve = Array.from({length:41}, (_, index) => [index * 2.5, bsc(index * 2.5, flipped).information]);
    const special = flipped === 50 ? '翻轉率是 50% 時，無論送 0 或 1，收到 1 的機率都一樣，所以輸出與輸入獨立。' :
      flipped === 100 ? '每次都翻轉時，已知通道規則的接收者只要翻回去，就能還原輸入。' :
      '固定翻轉率時，給定輸入後的熵固定；調整輸入分布只會改變輸出熵。';
    return {
      context: `送出 1 的機率是 ${sent}%，翻轉率是 ${flipped}%。`,
      prompt: '目前的輸入分布，能達到這條通道的容量嗎？',
      choices: [['equal', '達到容量，而且容量大於 0'], ['below', '互資訊低於容量'], ['zero', '互資訊與容量都是 0']],
      correct: choice,
      hint: '輸出 0、1 一樣常見時，輸出熵才達到 1 bit。',
      outcome: `互資訊 ${bit(information)}／次。容量 ${bit(capacity)}／次。`,
      explanation: `${special} 互資訊是 ${fixed(output)} − ${fixed(conditional)} bit。兩項依序是輸出熵、知道輸入後的輸出熵。`,
      facts: [['收到 1 的機率', `${(100 * y).toFixed(1)}%`], ['輸出熵 H(Y)', bit(output)], ['給定輸入的輸出熵 H(Y｜X)', bit(conditional)]],
      tables: [{ caption: '固定翻轉率時，三種輸入分布的比較', headings: ['送出 1 的機率', '收到 1 的機率', '互資訊（bit／次）'], rows: [0, 50, 100].map(q => { const v = bsc(q, flipped); return [`${q}%`, `${(100 * v.y).toFixed(1)}%`, fixed(v.information)]; }) }],
      plots: [{ kind: 'xy', title: '輸入分布與互資訊', description: '實心點是目前輸入的互資訊。虛線是這條通道的容量。', range: [0, 100, 0, 1], xLabel: '送出 1 的機率（%）', yLabel: '互資訊（bit／次）', xStep:25, yStep:0.25, segments: [...curve.slice(1).map((to, i) => ({from:curve[i],to})), {from:[0,capacity],to:[100,capacity],tone:'secondary',dashed:true}], points:[{x:sent,y:information,tone:'accent'}] }],
      setup: `送出 1：${sent}%；翻轉：${flipped}%`,
    };
  },
  takeaway: {
    prompt: '比較 50% 與 100% 翻轉的結果。為什麼翻得更頻繁，反而可以讓接收端完全還原？',
    answer: '50% 時，0 和 1 產生相同的輸出分布。100% 時，輸出永遠是輸入的相反值，反轉一次就能拿回輸入。容量衡量可用資訊，要看輸出與輸入的關係。',
  },
  sources: [
    { label: '陳伯寧《資訊理論》第 4 章 §4.2、§4.5.1，印刷 I:4-8–9、I:4-48–50', href: flipProbability + '#page=9', note: '二元對稱通道定義、條件熵與 Example 4.18 的容量。滑桿組合由本站編寫。' },
  ],
}];
