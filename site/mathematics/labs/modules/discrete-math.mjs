const truth = value => value ? "真" : "假";
const implies = (left, right) => !left || Boolean(right);
const assignments = [[1, 1], [1, 0], [0, 1], [0, 0]];

const formulaPairs = {
  converse: {
    label: "原命題與逆命題",
    left: "p → q",
    right: "q → p",
    leftValue: implies,
    rightValue: (p, q) => implies(q, p),
  },
  contrapositive: {
    label: "原命題與逆否命題",
    left: "p → q",
    right: "¬q → ¬p",
    leftValue: implies,
    rightValue: (p, q) => implies(!q, !p),
  },
  orNegation: {
    label: "否定且改成或",
    left: "¬(p ∧ q)",
    right: "¬p ∨ ¬q",
    leftValue: (p, q) => !(p && q),
    rightValue: (p, q) => !p || !q,
  },
  andNegation: {
    label: "否定後保留且",
    left: "¬(p ∧ q)",
    right: "¬p ∧ ¬q",
    leftValue: (p, q) => !(p && q),
    rightValue: (p, q) => !p && !q,
  },
};

function compareTruthRows({ pair, p, q }) {
  const { label, left, right, leftValue, rightValue } = formulaPairs[pair];
  const leftResult = leftValue(p, q);
  const rightResult = rightValue(p, q);
  const selectedIsCounterexample = leftResult !== rightResult;
  const differences = assignments.filter(([a, b]) => leftValue(a, b) !== rightValue(a, b));
  const selectedObservation = selectedIsCounterexample
    ? "這一列一真一假，找到了反例。"
    : "這一列兩式都為" + truth(leftResult) + "。";
  const overall = differences.length
    ? "四列中有 " + differences.length + " 列不同，兩式不等價。"
    : "四列全相同，兩式邏輯等價。";
  return {
    setup: label + "／p " + truth(p) + "、q " + truth(q),
    prompt: "這一列的兩式同真同假嗎？",
    choices: [["same", "兩式同真或同假"], ["different", "一真一假"]],
    correct: selectedIsCounterexample ? "different" : "same",
    context: "比較 " + left + " 和 " + right + "。目前 p 為" + truth(p) + "，q 為" + truth(q) + "。",
    outcome: selectedObservation + overall,
    hint: "用同一組 p、q 分別計算兩式。遇到條件句時先看箭頭左側是否為真。",
    explanation: selectedIsCounterexample
      ? "同一組 p、q 代入後一真一假，這一列就能推翻等價。"
      : "這一列相同。要知道兩式是否等價，還得看其餘三列。",
    facts: [
      ["這一列的左式", truth(leftResult)],
      ["這一列的右式", truth(rightResult)],
    ],
    tables: [{
      caption: "同一組真值代入兩式",
      headings: ["p", "q", left, right, "判讀"],
      rows: assignments.map(([a, b]) => {
        const first = leftValue(a, b);
        const second = rightValue(a, b);
        const status = first === second ? "相同" : "反例";
        const isSelected = a === p && b === q;
        return [truth(a), truth(b), truth(first), truth(second), isSelected ? status + "（本列）" : status];
      }),
    }],
  };
}

const vertices = ["A", "B", "C", "D", "E", "F"];
const edges = ["AB", "BC", "CA", "DE", "EF", "FD", "CD", "BE"];
const positions = {
  A: [-2, 0],
  B: [-1, 0.9],
  C: [-1, -0.9],
  D: [1, -0.9],
  E: [1, 0.9],
  F: [2, 0],
};
const edgeName = edge => edge[0] + "–" + edge[1];
const edgeMask = selected => edges.reduce(
  (mask, edge, index) => selected.includes(edge) ? mask | (1 << index) : mask,
  0,
);
const twoTriangles = edges.slice(0, 6);

function degreesAndComponents(selected) {
  const neighbors = Object.fromEntries(vertices.map(vertex => [vertex, []]));
  for (const [a, b] of selected) {
    neighbors[a].push(b);
    neighbors[b].push(a);
  }

  const components = new Map();
  let count = 0;
  for (const vertex of vertices) {
    if (!neighbors[vertex].length || components.has(vertex)) continue;
    count += 1;
    const frontier = [vertex];
    components.set(vertex, count);
    for (const current of frontier) {
      for (const adjacent of neighbors[current]) {
        if (components.has(adjacent)) continue;
        components.set(adjacent, count);
        frontier.push(adjacent);
      }
    }
  }
  const degree = vertex => neighbors[vertex].length;
  return { count, components, degree, odd: vertices.filter(vertex => degree(vertex) % 2 === 1) };
}

function buildEulerTrail(selected, start) {
  const unused = new Set(selected);
  const stack = [start];
  const reverse = [];
  while (stack.length) {
    const current = stack.at(-1);
    const edge = [...unused].find(candidate => candidate.includes(current));
    if (edge) {
      unused.delete(edge);
      stack.push(edge[0] === current ? edge[1] : edge[0]);
    } else {
      reverse.push(stack.pop());
    }
  }
  return reverse.reverse().join(" → ");
}

function eulerExperiment({ keptEdges }) {
  const selected = edges.filter((_, index) => (keptEdges & (1 << index)) !== 0);
  const { count, components, degree, odd } = degreesAndComponents(selected);
  const joined = selected.map(edgeName).join("、") || "無";
  const oddNames = odd.join("、") || "無";
  const connected = count === 1;
  let correct = "impossible";
  let outcome = "含邊的部分分成 " + count + " 塊，無法用一趟走完全部邊。";
  let explanation = "目前有 " + count + " 個含邊的連通分量。一趟走法只能留在同一個分量內。";
  const facts = [
    ["保留的邊", selected.length + " 條"],
    ["含邊的連通分量", String(count)],
    ["奇度數頂點", oddNames],
  ];

  if (!selected.length) {
    correct = "empty";
    outcome = "目前沒有邊，只有停在原地的零步情形。";
    explanation = "歐拉判準在本實驗中用於至少有一條邊的圖。勾選一條邊，就能觀察需要走的路徑。";
  } else if (connected && odd.length === 0) {
    correct = "closed";
    outcome = "有歐拉迴路，可以走完所有邊並回到起點。";
    explanation = "有邊的頂點都連通，所有度數也都是偶數。每走完一圈，剩下的邊仍然成對。若還有邊可走，便在共用的頂點接上下一圈。";
    facts.push(["一條合法迴路", buildEulerTrail(selected, vertices.find(vertex => degree(vertex) > 0))]);
  } else if (connected && odd.length === 2) {
    correct = "open";
    outcome = "可以走完所有邊，起點和終點必須分別是 " + odd.join("、") + "。";
    explanation = "這兩點的度數為奇數，分別要留下一次沒有配對的出發和抵達。其他頂點每次到達都可配對一次離開。";
    facts.push(["一條合法路徑", buildEulerTrail(selected, odd[0])]);
  } else if (connected) {
    outcome = "圖已連通，但有 " + odd.length + " 個奇度數頂點，無法用一趟走完全部邊。";
    explanation = "這張圖有 " + odd.length + " 個奇度數頂點，中途的進出必須成對。一趟開放路徑只容許起點和終點各留一次未配對。";
  }

  return {
    setup: selected.length + " 條邊／" + joined,
    prompt: "能用一筆走完所有邊嗎？",
    choices: [
      ["closed", "能，並回到起點"],
      ["open", "能，起終點不同"],
      ["impossible", "無法一筆畫完"],
      ["empty", "沒有邊可走"],
    ],
    correct,
    context: "目前保留 " + selected.length + " 條邊（" + joined + "）。",
    outcome,
    hint: "先看有邊的點是否都連在一起，再數接了奇數條邊的點。",
    explanation,
    facts,
    tables: [{
      caption: "用度數和連通分量核對",
      headings: ["頂點", "度數", "奇偶", "連通分量"],
      rows: vertices.map(vertex => [
        vertex,
        degree(vertex),
        degree(vertex) % 2 ? "奇" : "偶",
        components.has(vertex) ? components.get(vertex) : "孤立",
      ]),
    }],
    plots: [{
      kind: "xy",
      title: "現在的路網",
      description: "線段是保留的邊。紅點接了奇數條邊，可以先從那裡找起點和終點。",
      range: [-2.55, 2.55, -1.55, 1.55],
      xLabel: "",
      yLabel: "",
      hideGrid: true,
      equalScale: true,
      segments: selected.map(([a, b]) => ({ from: positions[a], to: positions[b] })),
      points: vertices.map(vertex => ({
        x: positions[vertex][0],
        y: positions[vertex][1],
        label: vertex,
        tone: odd.includes(vertex) ? "danger" : degree(vertex) ? "primary" : "muted",
      })),
    }],
  };
}

export const labs = [
  {
    slug: "truth-table-counterexamples",
    title: "真值表與等價反例",
    summary: "改變命題的寫法與真值指派，找出推翻等價的一列。",
    intro: [
      "同一組 p、q 代進兩式，哪怕只有一列一真一假，兩式就不等價。四列結果都一樣，才叫等價。",
      "p → q 只在 p 真、q 假時為假。若換成含 ¬、∧、∨ 的式子，三個符號依序讀作「取反」、「且」、「至少一邊為真」。",
    ],
    unit: "/principle-explorer-pages/mathematics/logic-proof/",
    related: [
      { href: "/principle-explorer-pages/logic/propositions/#l2", label: "回讀條件句與反例" },
      { href: "/principle-explorer-pages/logic/depth.html#entail", label: "回讀逐列檢查與反例" },
    ],
    keywords: ["真值表", "邏輯等價", "反例", "逆否命題", "truth table"],
    instructions: [
      "按「只把 q 改成假」，看哪一式先變成假。",
      "換成逆否命題，再看同一列。原來的反例還在嗎？",
    ],
    controls: [
      {
        id: "pair",
        label: "比較哪兩個式子",
        type: "select",
        default: "converse",
        options: Object.entries(formulaPairs).map(([id, pair]) => [id, pair.left + " 與 " + pair.right]),
      },
      { id: "p", label: "p 的真值", type: "select", default: 1, options: [[1, "真"], [0, "假"]] },
      { id: "q", label: "q 的真值", type: "select", default: 1, options: [[1, "真"], [0, "假"]] },
    ],
    presets: [
      { label: "兩個條件都真", values: { pair: "converse", p: 1, q: 1 } },
      { label: "只把 q 改成假", values: { pair: "converse", p: 1, q: 0 } },
      { label: "換成逆否命題", values: { pair: "contrapositive", p: 1, q: 0 } },
    ],
    evaluate: compareTruthRows,
    takeaway: {
      prompt: "你找到一列兩式都為假。這一列能證明等價、推翻等價，還是要繼續檢查？",
      answer: "要繼續檢查。這一列的兩式同為假，所以結果相同。四列都相同才證明等價，任一列出現相異真值就足以推翻等價。",
    },
    sources: [{
      label: "Oscar Levin《Discrete Mathematics: An Open Introduction》第 4 版 §1.3.3",
      note: "採用定義 1.3.5 的逐列判準與定理 1.3.6 的逆否等價。參數控制與比較步驟為本站編寫。",
      href: "https://discrete.openmathbooks.org/dmoi4/sec_logic-rules.html",
    }],
  },
  {
    slug: "euler-trail-design",
    title: "一筆畫的連通與度數實驗",
    summary: "增減無向圖的邊，分辨圖不連通、起終點不同和可以繞回起點的情況。",
    intro: [
      "一筆畫要把每條邊恰好走一次，途中可以重訪同一個點。回到出發點的走法叫歐拉迴路。",
      "先看有邊的點是否連在一起。中途每到一點，都要一進一出。若正好兩點各接奇數條邊，那兩點就是起終點。若所有點都接偶數條邊，連通時就能走回起點。",
    ],
    unit: "/principle-explorer-pages/mathematics/units/graphs/",
    related: [
      { href: "/principle-explorer-pages/mathematics/graph-euler-trails/#parity", label: "回讀歐拉路徑的奇偶判準" },
      { href: "/principle-explorer-pages/mathematics/graph-euler-trails/#splice", label: "回讀如何接合兩段迴路" },
    ],
    keywords: ["歐拉路徑", "歐拉迴路", "一筆畫", "連通", "Euler trail"],
    instructions: [
      "按「加入 C–D」接起兩個三角形。看哪兩點變紅。",
      "再加 B–E，查哪些點接了奇數條邊。",
      "保留兩條跨接邊，再移除 B–C 和 D–E，看起終點怎麼變。",
    ],
    controls: [{
      id: "keptEdges",
      label: "保留哪些邊",
      type: "bits",
      default: edgeMask(twoTriangles),
      items: edges.map(edgeName),
      help: "點一下加邊，再點一下移除。",
    }],
    presets: [
      { label: "兩個三角形", values: { keptEdges: edgeMask(twoTriangles) } },
      { label: "加入 C–D", values: { keptEdges: edgeMask([...twoTriangles, "CD"]) } },
      { label: "再加入 B–E", values: { keptEdges: edgeMask(edges) } },
      { label: "移除 B–C 與 D–E", values: { keptEdges: edgeMask(["AB", "CA", "EF", "FD", "CD", "BE"]) } },
    ],
    evaluate: eulerExperiment,
    takeaway: {
      prompt: "若一張圖所有頂點的度數都是偶數，還要檢查什麼，才能保證走成歐拉迴路？",
      answer: "至少有一條邊，且所有與邊相接的頂點都連在同一個分量。若分成多塊，從一塊出發的走法到不了另一塊；孤立點不需要走。",
    },
    sources: [{
      label: "Oscar Levin《Discrete Mathematics: An Open Introduction》第 4 版 §2.4",
      note: "§2.4.2 的進出配對與迴路接合提供推論依據。沿用本站課文明示的連通前提，將雙三角形延伸成跨接與刪邊實驗。",
      href: "https://discrete.openmathbooks.org/dmoi4/sec_gt-paths.html",
    }],
  },
];
