function display(value) {
  return Number(value.toFixed(3)).toString();
}

function percent(value) {
  return `${(100 * value).toFixed(2)}%`;
}

const fixedValues = [2, 3, 4, 6, 8, 9, 12, 13];
const baselineValue = 14;

function distribution(value) {
  const sorted = [...fixedValues, value].sort((a, b) => a - b);
  const mean = sorted.reduce((sum, x) => sum + x, 0) / sorted.length;
  const variance = sorted.reduce((sum, x) => sum + (x - mean) ** 2, 0) / (sorted.length - 1);
  const median = sorted[4];
  const q1 = (sorted[1] + sorted[2]) / 2;
  const q3 = (sorted[6] + sorted[7]) / 2;
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const inliers = sorted.filter(x => x >= lowerFence && x <= upperFence);
  const outside = sorted.filter(x => x < lowerFence || x > upperFence);
  const lower = inliers[0];
  const upper = inliers.at(-1);
  return {sorted, mean, median, q1, q3, iqr, sd: Math.sqrt(variance), lowerFence, upperFence, lower, upper, outside};
}

function boxSegments(data, y, tone) {
  const {q1, q3, median, lower, upper} = data;
  const top = y + 0.17;
  const bottom = y - 0.17;
  return [
    [[lower, y], [q1, y]], [[q3, y], [upper, y]],
    [[lower, y - 0.11], [lower, y + 0.11]], [[upper, y - 0.11], [upper, y + 0.11]],
    [[q1, top], [q3, top]], [[q1, bottom], [q3, bottom]],
    [[q1, bottom], [q1, top]], [[q3, bottom], [q3, top]], [[median, bottom], [median, top]],
  ].map(([from, to]) => ({from, to, tone}));
}

function evaluateOutlier({value}) {
  const original = distribution(baselineValue);
  const current = distribution(value);
  const correct = value === baselineValue ? 'neither' : current.median === original.median ? 'mean' : 'both';
  const difference = (value - baselineValue) / original.sorted.length;
  const meanChange = difference === 0 ? '不變' : `${difference > 0 ? '增加' : '減少'} ${display(Math.abs(difference))}`;
  const medianChange = current.median === original.median ? '不變' : `從 ${original.median} 變成 ${current.median}`;
  const outside = current.outside.length ? current.outside.join('、') : '無';
  return {
    prompt: '和第九筆是 14 時相比，哪些中心量改變了？',
    choices: [['mean', '只有平均數改變'], ['both', '平均數和中位數都改變'], ['neither', '兩者都相同']],
    correct,
    hint: '平均數看九筆的總和。中位數看排好後的第五筆。',
    context: `八筆固定在 ${fixedValues.join('、')}，第九筆目前是 ${value}。`,
    outcome: `右鬚停在 ${current.upper}。${outside === '無' ? '沒有紅點。' : `紅點是 ${outside}。`}平均數${meanChange}，中位數${medianChange}。`,
    explanation: `右界在 ${display(current.upperFence)}，右鬚延伸到界線內最大的觀察值 ${current.upper}。九筆的總和改變 ${value - baselineValue}，平均數的差是 ${display(difference)}。排序後第五筆是 ${current.median}。`,
    setup: `第九筆 ${value}，原來是 14`,
    tables: [{
      caption: '基準和目前資料的摘要', headings: ['摘要', '基準', '目前'],
      rows: [
        ['平均數', display(original.mean), display(current.mean)],
        ['中位數', original.median, current.median],
        ['樣本標準差', display(original.sd), display(current.sd)],
        ['Q1 至 Q3', `${display(original.q1)} 至 ${display(original.q3)}`, `${display(current.q1)} 至 ${display(current.q3)}`],
        ['四分位距', display(original.iqr), display(current.iqr)],
        ['左鬚至右鬚', `${original.lower} 至 ${original.upper}`, `${current.lower} 至 ${current.upper}`],
        ['箱鬚判定界線', `${display(original.lowerFence)} 至 ${display(original.upperFence)}`, `${display(current.lowerFence)} 至 ${display(current.upperFence)}`],
      ],
    }],
    plots: [{
      kind: 'xy', title: '同一筆資料移動前後',
      description: '上排是原來，下排是目前。箱內直線是中位數，箱子上方的藍點是平均數，紅點超出判定界線。',
      range: [-1, 37, 0, 3], xLabel: '觀察值', yLabel: '2 原來 ／ 1 目前', xStep: 6, yStep: 1,
      segments: [...boxSegments(original, 2, 'muted'), ...boxSegments(current, 1, 'primary')],
      points: [
        {x: original.mean, y: 2.33, tone: 'secondary'},
        {x: current.mean, y: 1.33, tone: 'secondary'},
        ...original.outside.map(x => ({x, y: 2, tone: 'danger'})),
        ...current.outside.map(x => ({x, y: 1, tone: 'danger'})),
      ],
    }],
  };
}

const z = 1.96;
const zSquared = z * z;

function wilsonInterval(k, n) {
  const pHat = k / n;
  const divisor = 1 + zSquared / n;
  const midpoint = (pHat + zSquared / (2 * n)) / divisor;
  const halfWidth = z * Math.sqrt((pHat * (1 - pHat) + zSquared / (4 * n)) / n) / divisor;
  return [k === 0 ? 0 : midpoint - halfWidth, k === n ? 1 : midpoint + halfWidth];
}

function binomialIntervals(n, p) {
  let coefficient = 1;
  const rows = [];
  for (let k = 0; k <= n; k++) {
    const probability = coefficient * p ** k * (1 - p) ** (n - k);
    const [lower, upper] = wilsonInterval(k, n);
    const contains = lower - 1e-12 <= p && p <= upper + 1e-12;
    rows.push({k, probability, lower, upper, contains});
    coefficient *= (n - k) / (k + 1);
  }
  return rows;
}

function evaluateCoverage({n, p}) {
  const intervals = binomialIntervals(n, p);
  const coverage = intervals.reduce((sum, row) => sum + (row.contains ? row.probability : 0), 0);
  const averageWidth = intervals.reduce((sum, row) => sum + row.probability * (row.upper - row.lower), 0);
  const hits = intervals.filter(row => row.contains).map(row => row.k);
  return {
    prompt: '名目 95% 的 Wilson 區間，在這個設定的實際涵蓋率達到 95% 了嗎？',
    choices: [['above', '達到 95% 或更高'], ['below', '低於 95%']],
    correct: coverage >= 0.95 ? 'above' : 'below',
    hint: '找出碰到虛線的橫線，再加上這些結果各自的抽樣機率。',
    context: `每次抽 ${n} 筆，母體成功率是 ${percent(p)}。`,
    outcome: `實際涵蓋率 ${percent(coverage)}，平均寬度 ${(100 * averageWidth).toFixed(2)} 個百分點。`,
    explanation: `涵蓋母體比例的成功次數為 ${hits.join('、') || '無'}。這些結果的二項抽樣機率加起來是 ${percent(coverage)}。平均寬度同樣用各結果的抽樣機率加權。`,
    setup: `n = ${n}，p = ${percent(p)}`,
    facts: [['計算方式', '逐項使用二項抽樣機率。表格的機率與區間端點為顯示用近似值。']],
    tables: [{
      caption: '各成功次數的區間和抽樣機率',
      headings: ['成功次數 k', '抽樣機率', 'Wilson 區間', '含 p'],
      rows: intervals.map(({k, probability, lower, upper, contains}) => [
        k, probability > 0 && probability < 0.00005 ? '小於 0.01%' : percent(probability),
        `${percent(lower)} 至 ${percent(upper)}`, contains ? '是' : '否',
      ]),
    }],
    plots: [{
      kind: 'xy', title: '哪些區間碰到母體比例？',
      description: '每條橫線是一個 Wilson 區間。碰到母體比例虛線的是綠線，錯過虛線的是紅線。',
      range: [-0.03, 1.03, -0.6, n + 0.6], xLabel: '比例（0 至 1）', yLabel: '成功次數 k', xStep: 0.25, yStep: n <= 10 ? 1 : 5,
      segments: [
        {from: [p, -0.6], to: [p, n + 0.6], tone: 'muted', dashed: true},
        ...intervals.map(({k, lower, upper, contains}) => ({from: [lower, k], to: [upper, k], tone: contains ? 'primary' : 'danger'})),
      ],
      points: [],
    }],
  };
}

export const labs = [
  {
    slug: 'outliers-and-robust-summaries',
    title: '移動一筆資料，右鬚會去哪？',
    summary: '只移動第九筆，看看平均數、中位數和箱鬚各怎麼變。',
    intro: [
      '八筆資料留在原位，只動第九筆。看右鬚、紅點和代表平均數的藍點各往哪裡走。',
      '先除去中位數，再取前、後四筆各自的中位數為 Q1 和 Q3。四分位距 IQR = Q3 − Q1。箱鬚延伸到 Q1 − 1.5 IQR 與 Q3 + 1.5 IQR 之內（含端點）最遠的觀察值。',
    ],
    unit: '/principle-explorer-pages/mathematics/units/statistical-exploration-and-design-unit/',
    related: [
      {href: '/principle-explorer-pages/mathematics/statistics/descriptive-distributions-and-robust-summaries/#quartiles-and-boxplots', label: '由四分位數與 1.5 IQR 讀出箱形圖'},
      {href: '/principle-explorer-pages/mathematics/statistics/descriptive-distributions-and-robust-summaries/#location-and-spread', label: '平均數、中位數與散布的定義'},
    ],
    keywords: ['離群值', '箱形圖', '四分位距', 'median', 'robust statistics'],
    instructions: [
      '把第九筆從 27 移到 26，看看下排的右鬚接到哪裡。',
      '再把第九筆移到 7，比較箱內的中位數線和上方的平均數點。',
    ],
    controls: [{id: 'value', label: '第九筆', type: 'range', min: 0, max: 36, step: 1, default: 27}],
    presets: [
      {label: '移到 26', values: {value: 26}},
      {label: '移到 27', values: {value: 27}},
      {label: '移到 7', values: {value: 7}},
    ],
    evaluate: evaluateOutlier,
    takeaway: {
      prompt: '最大值從 26 移到 27，右鬚為什麼縮回 13？',
      answer: '兩個箱子的右界都是 26。當第九筆是 26，右鬚就能接到它。移到 27 後，它變成紅點，界線內最大的觀察值剩下 13。',
    },
    sources: [
      {label: 'David M. Lane 等《Introduction to Statistics》頁 92–96、131–135、144–148', href: 'https://www.onlinestatbook.com/Online_Statistics_Education.pdf#page=92', note: '參考箱形圖、中心量與散布量的定義。本 Lab 固定同一種四分位數規約，資料與比較題為本站自編。'},
      {label: 'Online Statistics Education｜Mean and Median Demonstration', href: 'https://www.onlinestatbook.com/2/summarizing_distributions/mean_median_sim.html', note: '參考讓讀者修改資料再比較中心量的設計。'},
    ],
  },
  {
    slug: 'wilson-interval-coverage',
    title: 'Wilson 信賴區間與實際涵蓋率',
    summary: '把每次抽樣的筆數加倍，看看區間寬度和涵蓋率怎麼變。',
    intro: [
      '虛線是真正的母體比例。一次抽樣得到的成功次數，決定你落在圖上的哪一條橫線。',
      '各筆獨立成功的機率是母體比例 p。Wilson 區間保留通過分數檢定的候選 p₀，也就是滿足 (k − np₀)² ≤ 1.96² n p₀(1 − p₀) 的比例。',
      '會抽到每條橫線的機率通常不同。把碰到虛線的橫線各自對應的機率加起來，才是這個方法在目前設定下的涵蓋率。',
    ],
    unit: '/principle-explorer-pages/mathematics/units/robust-statistical-inference-unit/',
    related: [
      {href: '/principle-explorer-pages/mathematics/statistics/proportion-score-intervals-and-testing/#wilson-score', label: '由分數檢定反解 Wilson 區間'},
      {href: '/principle-explorer-pages/mathematics/statistics/confidence-interval-coverage/#coverage', label: '從重複抽樣讀出涵蓋率'},
    ],
    keywords: ['Wilson 信賴區間', '涵蓋率', '覆蓋率', 'coverage', '二項分布'],
    instructions: [
      '把每次抽樣從 5 筆改成 10 筆，母體成功率維持 5%。看看平均寬度和涵蓋率是不是一起下降。',
      '展開「為什麼會這樣？」看表裡碰到虛線的區間各有多大機率。',
    ],
    controls: [
      {id: 'n', label: '每次抽樣筆數', type: 'select', default: 5, options: [[5, '5 筆'], [10, '10 筆'], [20, '20 筆']]},
      {id: 'p', label: '母體成功率 p（0 至 1）', type: 'range', min: 0, max: 1, step: 0.01, default: 0.05},
    ],
    presets: [
      {label: '5 筆、成功率 5%', values: {n: 5, p: 0.05}},
      {label: '10 筆、成功率 5%', values: {n: 10, p: 0.05}},
      {label: '10 筆、成功率 50%', values: {n: 10, p: 0.5}},
    ],
    evaluate: evaluateCoverage,
    takeaway: {
      prompt: '為什麼從 5 筆改成 10 筆後，平均區間縮短，涵蓋率也下降？',
      answer: '母體比例維持 5% 時，兩組設定都只有成功 0 次或 1 次的區間碰到虛線。抽 10 筆比抽 5 筆更容易成功至少 2 次，所以涵蓋率下降。',
    },
    sources: [
      {label: 'David M. Lane 等《Introduction to Statistics》頁 337–338、358–359', href: 'https://www.onlinestatbook.com/Online_Statistics_Education.pdf#page=337', note: '參考重複抽樣下的信賴區間涵義與比例估計的抽樣模型。'},
      {label: 'NIST/SEMATECH e-Handbook §7.2.4.1｜Wilson interval', href: 'https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm', note: '參考 Wilson 端點，本站用二項機率逐項加總得到其有限樣本涵蓋率。'},
      {label: 'Online Statistics Education｜Confidence Interval Demonstration', href: 'https://onlinestatbook.com/mobile/estimation/ci_sim.html', note: '參考以橫線顯示區間、用母體參數的固定位置比對涵蓋，計算改為二項枚舉。'},
    ],
  },
];
