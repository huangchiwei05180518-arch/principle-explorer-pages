function gcd(a, m) {
  while (m) [a, m] = [m, a % m];
  return a;
}

function congruenceExperiment({ a, b, m }) {
  const d = gcd(a, m);
  const bResidue = b % m;
  const hits = [];
  const rows = [];
  for (let x = 0; x < m; x += 1) {
    const remainder = (a * x) % m;
    const matches = remainder === bResidue;
    if (matches) hits.push(x);
    rows.push([x, remainder, matches ? "符合" : "—"]);
  }

  const step = m / d;
  const equation = a + "x ≡ " + b + "（mod " + m + "）";
  let explanation;
  if (!hits.length) {
    explanation = "a 和 m 都是 " + d + " 的倍數，ax 除以 m 的餘數也一定是 " + d + " 的倍數。b 除以 " + d + " 餘 " + (b % d) + "，所以對不上。";
  } else if (step === 1) {
    explanation = "a 和 b 都是 m 的倍數。ax 和 b 除以 m 都餘 0，所以每個 x 都符合。";
  } else {
    explanation = "a、b 和 m 同除以 " + d + " 後，新係數和模數互質。縮小的方程只有一類解，就是 x 除以 " + step + " 餘 " + hits[0] + "。回到原範圍 0～" + (m - 1) + "，每隔 " + step + " 就出現一個解。";
  }

  return {
    setup: equation,
    context: equation + "，檢查 x = 0～" + (m - 1) + "。",
    prompt: "有幾個點落在目標線上？",
    choices: [["none", "無解"], ["one", "一解"], ["many", "多解"]],
    correct: hits.length ? hits.length === 1 ? "one" : "many" : "none",
    outcome: hits.length ? hits.length + " 個解：x = " + hits.join("、") : "無解，沒有點落在目標線上。",
    hint: "a 和 m 的最大公因數能整除 b 嗎？",
    explanation,
    facts: [
      ["gcd(a,m)", String(d)],
      ["整數解的間距", hits.length ? String(step) : "—"],
    ],
    tables: [{
      caption: "各個 x 的代入結果",
      headings: ["x", "ax 取餘", "相符"],
      rows,
    }],
    plots: [{
      kind: "xy",
      title: "哪些 x 符合？",
      description: "一點對應一個 x。落在虛線上的點就是解。",
      range: [-0.5, m - 0.5, -0.5, m - 0.5],
      xLabel: "x",
      yLabel: "ax 除以 m 的餘數",
      xStep: m > 10 ? 4 : 1,
      yStep: m > 10 ? 4 : 1,
      points: rows.map(([x, y]) => ({ x, y, tone: y === bResidue ? "accent" : "muted" })),
      segments: [{ from: [0, bResidue], to: [m - 1, bResidue], tone: "accent", dashed: true }],
    }],
  };
}

function powerExperiment({ base, modulus, target }) {
  const remainders = [];
  const firstIndex = new Map();
  let remainder = 1;
  while (!firstIndex.has(remainder)) {
    firstIndex.set(remainder, remainders.length);
    remainders.push(remainder);
    remainder = (base * remainder) % modulus;
  }
  const start = firstIndex.get(remainder);
  const period = remainders.length - start;
  const hasPrefix = start > 0;
  const d = gcd(base, modulus);
  const targetIndex = target < start ? target : start + (target - start) % period;
  const cycle = remainders.slice(start);
  const equation = "底數 " + base + "，模數 " + modulus;
  const initialReturn = "第 " + period + " 步第一次回到 1，從第 0 步起每 " + period + " 步重複。";
  const laterReturn = "第 " + start + " 步進入循環，之後每 " + period + " 步重複。";
  const stopped = "從第 " + start + " 步起固定餘 " + remainder + "。";

  return {
    setup: equation + "／查第 " + target + " 步",
    context: "從 1 開始，每次乘 " + base + "，再對 " + modulus + " 取餘數。",
    prompt: "第一次重複時，會回到哪裡？",
    choices: [
      ["start", "回到 1"],
      ["later", "跳過 1，循環數個餘數"],
      ["fixed", "停在另一個餘數"],
    ],
    correct: hasPrefix ? period === 1 ? "fixed" : "later" : "start",
    outcome: hasPrefix ? period === 1 ? stopped : laterReturn : initialReturn,
    hint: "找一個出現兩次的餘數，回頭看它第一次在哪一步。",
    explanation: hasPrefix
      ? "底數和模數的公因數 " + d + " 也整除每個正次方的餘數，所以回不到 1。回到同一個餘數後，下一步也一樣，於是開始重複。"
      : "底數和模數互質，每步都能乘逆元倒退。若第一次重複的餘數不是 1，就能倒退一步找到更早的重複。所以第一次重複必定回到 1，這時走的步數就是乘法階。",
    facts: [
      ["一圈", [...cycle, cycle[0]].join(" → ")],
      ["第 " + target + " 步的餘數", String(remainders[targetIndex]) + "（查表中第 " + targetIndex + " 步）"],
    ],
    tables: [{
      caption: "從第 0 步走到第一個重複餘數",
      headings: ["指數", "餘數", "所處位置"],
      rows: [...remainders, remainder].map((value, index) => {
        let stage = "循環內";
        if (index < start) stage = "循環前";
        if (index === start) stage = "循環起點";
        if (index === remainders.length) stage = "重現第 " + start + " 步";
        return [index, value, stage];
      }),
    }],
    plots: [{
      kind: "xy",
      title: "每一步的餘數",
      description: "橘點在循環前，綠點在循環內。兩個藍點是同一餘數的第一次和第二次出現。",
      range: [-0.5, Math.max(2, remainders.length) + 0.5, -0.5, modulus - 0.5],
      xLabel: "指數",
      yLabel: "餘數",
      xStep: remainders.length > 10 ? 2 : 1,
      yStep: modulus > 10 ? 3 : 1,
      points: [...remainders, remainder].map((y, x) => ({
        x, y, tone: x === start || x === remainders.length ? "secondary" : x < start ? "accent" : "primary",
      })),
      segments: [{ from: [start, remainder], to: [remainders.length, remainder], tone: "secondary", dashed: true }],
    }],
  };
}

export const labs = [
  {
    slug: "linear-congruence-solutions",
    title: "線性同餘的解數與間距",
    summary: "移動目標線，看四個解怎麼一起消失。",
    intro: [
      "ax ≡ b（mod m）要求 ax 和 b 除以 m 的餘數相同。圖上的虛線是 b 的餘數，碰到它的點就是解。",
      "令 d 為 a 和 m 的最大公因數。如果 d 不整除 b，就沒有解。如果能整除，0～m − 1 內恰有 d 個解，間距是 m/d。",
    ],
    unit: "/principle-explorer-pages/mathematics/units/divisibility/",
    related: [
      { href: "/principle-explorer-pages/mathematics/number-theory/linear/#exist", label: "回讀有解的條件" },
      { href: "/principle-explorer-pages/mathematics/number-theory/linear/#reduce", label: "回讀怎麼列齊所有解" },
    ],
    keywords: ["線性同餘", "最大公因數", "模逆元", "linear congruence"],
    instructions: [
      "把右端 b 從 12 改成 13，看虛線上的點。",
      "回到 b = 12，再把模數改成 19。",
      "比比看兩次的解數。",
    ],
    controls: [
      { id: "a", label: "係數 a", type: "range", min: 0, max: 12, step: 1, default: 8 },
      { id: "b", label: "右端 b", type: "range", min: 0, max: 20, step: 1, default: 12 },
      { id: "m", label: "模數 m", type: "range", min: 2, max: 20, step: 1, default: 20 },
    ],
    presets: [
      { label: "b = 12", values: { a: 8, b: 12, m: 20 } },
      { label: "b = 13", values: { a: 8, b: 13, m: 20 } },
      { label: "改用模 19", values: { a: 8, b: 12, m: 19 } },
    ],
    evaluate: congruenceExperiment,
    takeaway: {
      prompt: "若只知道 gcd(a,m) = 4，能斷定方程有四個餘數解嗎？需要再知道什麼？",
      answer: "還要知道 4 是否整除 b。若能整除，原模數下有四個不同餘數解，間距 m/4。若不能，方程無解。",
    },
    sources: [{
      label: "Karl-Dieter Crisman《Number Theory: In Context and Interactive》2024 年 6 月版 §5.1–§5.2",
      note: "§5.1 命題 5.1.1、5.1.3（書頁 55–56）支持有解判準與解數。§5.2（書頁 57 起）說明同時約去係數、右端與模數。本實驗另造參數組比較。",
      href: "https://www.math.gordon.edu/ntic/ntic/section-solve-lin-cong.html",
    }],
  },
  {
    slug: "modular-power-cycles",
    title: "模冪從哪一步開始循環？",
    summary: "同樣乘 2，換個模數就會走出不同循環。",
    intro: [
      "從 1 開始，每一步都乘同一個底數再取餘數。一個餘數出現第二次後，往下走的路徑就和上次一樣。",
      "底數和模數互質時，循環會回到 1。第一次回到 1 的步數叫乘法階。有大於 1 的公因數時，循環會從別的餘數開始。",
    ],
    unit: "/principle-explorer-pages/mathematics/units/divisibility/",
    related: [
      { href: "/principle-explorer-pages/mathematics/number-theory/order/#order", label: "回讀乘法階的存在條件" },
      { href: "/principle-explorer-pages/mathematics/number-theory/order/#boundary", label: "回讀有重複但回不到 1 的原因" },
    ],
    keywords: ["模冪", "乘法階", "循環", "週期", "multiplicative order"],
    instructions: [
      "點「模 6」，看看原本回到 1 的循環改從哪裡開始。",
      "再點「模 8」，看看循環剩幾個餘數。",
      "改一個較大的步數，從一圈的長度推回去。",
    ],
    controls: [
      { id: "base", label: "底數 a", type: "range", min: 1, max: 12, step: 1, default: 2 },
      { id: "modulus", label: "模數 m", type: "range", min: 2, max: 16, step: 1, default: 7 },
      { id: "target", label: "要查第幾步", type: "range", min: 0, max: 60, step: 1, default: 24 },
    ],
    presets: [
      { label: "模 7", values: { base: 2, modulus: 7, target: 24 } },
      { label: "模 6", values: { base: 2, modulus: 6, target: 24 } },
      { label: "模 8", values: { base: 2, modulus: 8, target: 24 } },
    ],
    evaluate: powerExperiment,
    takeaway: {
      prompt: "模 6 時，底數 2 在第 1、3 步都餘 2。能直接用「指數除以 2 的餘數」查任意正次方嗎？",
      answer: "先把循環起點第 1 步扣掉。正指數 n 對應到第 1 ＋ ((n − 1) 除以 2 的餘數) 步。直接把偶數指數指向第 0 步會讀到 1，但循環中的偶數指數都餘 4。",
    },
    sources: [{
      label: "Karl-Dieter Crisman《Number Theory: In Context and Interactive》2024 年 6 月版 §8.3.3.5、§9.1",
      note: "定義 8.3.10（書頁 116）及 §9.1（書頁 122 起）提供可逆元素與乘法階的背景。前段與循環的比較依本站〈模乘法階與冪的週期〉延伸。",
      href: "https://www.math.gordon.edu/ntic/ntic/section-intro-groups.html",
    }],
  },
];
