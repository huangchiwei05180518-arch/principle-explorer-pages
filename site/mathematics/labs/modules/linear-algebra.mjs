function display(value) {
  return Number(value.toFixed(3)).toString();
}

function vector(coordinates) {
  return `(${coordinates.map(display).join(', ')})`;
}

const matrixValues = [-2, -1, 0, 1, 2];
const coefficientLimit = Math.max(...matrixValues.map(Math.abs));

function evaluateGrid({a, b, c, d}) {
  const first = [a, c];
  const second = [b, d];
  const determinant = a * d - b * c;
  let rank = 2;
  if (determinant === 0) rank = [a, b, c, d].some(value => value !== 0) ? 1 : 0;
  const shape = ['原點', '同一直線上的線段', '有面積的平行四邊形'][rank];
  const apply = ([x, y]) => [a * x + b * y, c * x + d * y];
  const squareVertices = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const corners = squareVertices.map(apply);
  const orientation = determinant > 0 ? '保留頂點繞行方向' : determinant < 0 ? '反轉頂點繞行方向' : '面積為零';
  const columnDescription = rank === 0 ? '兩欄都是零向量，箭頭縮在原點。'
    : a === 0 && c === 0 ? '橘圈標出第一欄落在原點，青色箭頭標出第二欄。'
    : b === 0 && d === 0 ? '橘色箭頭標出第一欄，青圈標出第二欄落在原點。'
    : '橘色與青色箭頭分別標出矩陣的第一欄與第二欄。';
  const explanation = [
    '兩欄都為零，每個點都被送到原點。',
    '兩欄只提供一個方向，格線全都疊在同一條直線上。',
    '兩欄提供兩個獨立方向，所以方格仍有面積。',
  ][rank];

  return {
    prompt: '變換後的方格是什麼形狀？',
    choices: [['2', '有面積的平行四邊形'], ['1', '同一直線上的線段'], ['0', '原點']],
    correct: String(rank),
    hint: '行列式為零時，接著看是否還有一欄非零。',
    context: `A 的第一欄是 ${vector(first)}，第二欄是 ${vector(second)}。`,
    outcome: `方格的像是${shape}。秩為 ${rank}，單位方格變換後面積為 ${Math.abs(determinant)}。`,
    previewOutcome: `秩 ${rank} · 單位方格面積 ${Math.abs(determinant)}`,
    explanation,
    setup: `A 的兩欄為 ${vector(first)}、${vector(second)}`,
    facts: [['行列式與方向', `ad − bc = ${determinant}，${orientation}`]],
    tables: [{
      caption: '單位方格的四個角', headings: ['輸入', '輸出 Ax'],
      rows: squareVertices.map((vertex, i) => [vector(vertex), vector(corners[i])]),
    }],
    plots: [{
      kind: 'linear-grid', title: '單位方格的變換',
      description: `灰色虛線是原本的單位方格。亮色標出變換後留下的形狀，這次是${shape}。${columnDescription}`,
      matrix: [a, b, c, d], coefficientLimit,
    }],
  };
}

const lineBasis = [1, 2];
const squaredBasisLength = 5;

function multiplyLine(coefficient) {
  return lineBasis.map(component => component * coefficient);
}

function squaredDistance(point1, point2) {
  const dx = point1[0] - point2[0];
  const dy = point1[1] - point2[1];
  return dx * dx + dy * dy;
}

function evaluateProjection({x, y, t}) {
  const target = [x, y];
  const coefficientNumerator = x + 2 * y;
  const bestCoefficient = coefficientNumerator / squaredBasisLength;
  const candidate = multiplyLine(t);
  const projection = multiplyLine(bestCoefficient);
  const residualDot = coefficientNumerator - Math.round(squaredBasisLength * t);
  const correct = residualDot > 0 ? 'up' : residualDot < 0 ? 'down' : 'stay';
  const direction = {up: '增加', down: '減少', stay: '維持'};
  const minimum = squaredDistance(target, projection);
  const current = squaredDistance(target, candidate);
  const explanation = residualDot === 0
    ? (minimum === 0 ? '目標本身就在直線上，最佳殘差為零。' : '候選點到了投影。這時殘差垂直於直線，長度最短。')
    : `把 t ${direction[correct]}到 ${display(bestCoefficient)}，候選點就會移到投影。偏離投影會讓殘差平方多出 5(t − t⋆)²。`;

  return {
    prompt: '要到投影，t 該往哪邊調？',
    choices: [['up', '增加 t'], ['down', '減少 t'], ['stay', '維持 t']],
    correct,
    hint: '用 (b · a)/5 算出最佳係數，再和現在的 t 比。',
    context: `目標 b = ${vector(target)}。目前候選 t a 在 ${vector(candidate)}，直線方向 a = (1, 2)。`,
    outcome: `t 應${direction[correct]}。目前殘差平方為 ${display(current)}，最小值為 ${display(minimum)}。`,
    explanation,
    setup: `b = ${vector(target)}，t = ${display(t)}`,
    tables: [{
      caption: '候選解與正交投影', headings: ['量', '目前候選', '最佳解'],
      rows: [
        ['係數', display(t), display(bestCoefficient)],
        ['直線上的點', vector(candidate), vector(projection)],
        ['殘差與 a 的內積', residualDot, 0],
        ['殘差平方', display(current), display(minimum)],
      ],
    }],
    plots: [{
      kind: 'xy', title: '目標、候選與最佳投影',
      description: '橘色虛線連到目前候選點 ta，青色實線連到最近點 p。兩線都從目標 b 出發，重合時只畫青線。',
      range: [-4.5, 4.5, -4.5, 4.5], xLabel: '第一分量', yLabel: '第二分量', xStep: 1, yStep: 1, equalScale: true,
      segments: [
        {from: [-2.25, -4.5], to: [2.25, 4.5], tone: 'muted'},
        ...(residualDot ? [{from: candidate, to: target, tone: 'accent', dashed: true}] : []),
        {from: projection, to: target, tone: 'primary'},
      ],
      points: [
        ...(residualDot ? [{x: candidate[0], y: candidate[1], label: 'ta', tone: 'accent'}] : []),
        ...(minimum ? [{x: projection[0], y: projection[1], label: 'p', tone: 'primary'}] : []),
        {x, y, label: minimum ? 'b' : 'b = p', tone: 'secondary'},
      ],
    }],
  };
}

const matrixEntry = (id, label, defaultValue) => ({
  id, label, type: 'select', default: defaultValue,
  options: matrixValues.map(value => [value, String(value)]),
});

export const labs = [
  {
    slug: 'matrix-grid-rank',
    title: '線性映射下的方格與秩',
    summary: '換一個矩陣，看看方格會保有面積、壓成線段，還是縮到原點。',
    comparisonVideo: {
      source: 'matrix-rank-manimgl.mp4',
      poster: 'matrix-rank-manimgl.webp',
      description: '13 秒無聲動畫。方格先剪切成有面積的平行四邊形，秩為 2。接著壓成線段，秩為 1。最後縮到原點，秩為 0。',
    },
    intro: [
      '矩陣的第一欄告訴你向右走一格會到哪裡，第二欄告訴你往上走一格會到哪裡。其他格點用這兩步的組合就能找到。',
      '兩欄提供幾個獨立方向，秩就是幾。單位方格變換後的面積等於行列式的絕對值。',
    ],
    unit: '/principle-explorer-pages/mathematics/units/linear-maps-and-bases-unit/',
    related: [
      {href: '/principle-explorer-pages/mathematics/linear-algebra/linear-maps-kernel-image/#rank-nullity', label: '線性映射的像與秩'},
      {href: '/principle-explorer-pages/mathematics/linear-algebra/matrix-representations-change-of-basis/#basis-images', label: '從基底向量讀矩陣的各欄'},
    ],
    keywords: ['線性變換', '矩陣方格', 'matrix transformation', '行列式', 'rank'],
    instructions: [
      '在矩陣範例選「兩欄成倍數」，找找方格原來的直角去了哪裡。',
      '再選「四項皆零」，比較變換後各剩幾個方向。',
    ],
    controls: [matrixEntry('a', '左上 a', 1), matrixEntry('b', '右上 b', 1), matrixEntry('c', '左下 c', 0), matrixEntry('d', '右下 d', 1)],
    presets: [
      {label: '剪切方格', values: {a: 1, b: 1, c: 0, d: 1}},
      {label: '交換兩軸', values: {a: 0, b: 1, c: 1, d: 0}},
      {label: '兩欄成倍數', values: {a: 1, b: 2, c: 1, d: 2}},
      {label: '四項皆零', values: {a: 0, b: 0, c: 0, d: 0}},
      {label: '逆時針轉 90°', values: {a: 0, b: -1, c: 1, d: 0}},
      {label: '反向共線', values: {a: 2, b: -2, c: 1, d: -1}},
      {label: '第一欄為零', values: {a: 0, b: 1, c: 0, d: 2}},
      {label: '第二欄為零', values: {a: -2, b: 0, c: 1, d: 0}},
      {label: '放大與反射', values: {a: -2, b: 2, c: 2, d: 2}},
    ],
    evaluate: evaluateGrid,
    takeaway: {
      prompt: '兩個案例的行列式都是零。怎麼分辨方格會壓成線段還是原點？',
      answer: '看矩陣還有沒有非零欄。有一欄非零就能留下線段，兩欄都為零才會縮到原點。',
    },
    sources: [
      {label: 'Gilbert Strang《Introduction to Linear Algebra》第 5 版 §8.1，頁 401–403', note: '參考線性映射如何保留向量組合及線段關係。'},
      {label: 'Gilbert Strang《Introduction to Linear Algebra》第 5 版 §5.3，頁 273、277–278', note: '參考平行四邊形面積與行列式。矩陣組合與變形格線為本站自編。'},
      {label: 'MIT 18.06SC｜Linear Transformations and Their Matrices', href: 'https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/pages/positive-definite-matrices-and-applications/linear-transformations-and-their-matrices/', note: '參考把矩陣視為整個輸入空間的映射。'},
    ],
  },
  {
    slug: 'least-squares-projection',
    title: '最小平方解與正交殘差',
    summary: '拖動直線上的候選點，找出離目標最近的位置。',
    intro: [
      '每個 t 都給出直線上的一個候選點 ta。從候選點指向目標 b 的向量，叫做殘差。',
      '最短的殘差垂直於直線，與方向 a = (1, 2) 的內積為 0。用這個條件可算出最佳係數 t⋆ = (b · a)/(a · a)。',
    ],
    unit: '/principle-explorer-pages/mathematics/units/least-squares-unit/',
    related: [
      {href: '/principle-explorer-pages/mathematics/linear-algebra/least-squares-line-fit/#least-squares', label: '從殘差平方看最小平方法'},
      {href: '/principle-explorer-pages/mathematics/linear-algebra/subspace-projection-normal-equations/#normal-equations', label: '從殘差正交得到常態方程'},
    ],
    keywords: ['最小平方', 'least squares', '正交投影', '殘差', '投影矩陣'],
    instructions: [
      '拖「候選係數 t」，把橘色虛線的端點移到青色投影。',
      '再試「目標改為 (1, 2)」，看看殘差縮到多短。',
    ],
    controls: [
      {id: 'x', label: '目標 b 的第一分量', type: 'range', min: -3, max: 3, step: 1, default: 2},
      {id: 'y', label: '目標 b 的第二分量', type: 'range', min: -3, max: 3, step: 1, default: 3},
      {id: 't', label: '候選係數 t', type: 'range', min: -2, max: 2, step: 0.2, default: 0.4},
    ],
    presets: [
      {label: '同一目標・t = 0.4', values: {x: 2, y: 3, t: 0.4}},
      {label: '同一目標・t = 1.6', values: {x: 2, y: 3, t: 1.6}},
      {label: '目標改為 (1, 2)', values: {x: 1, y: 2, t: 1}},
    ],
    evaluate: evaluateProjection,
    takeaway: {
      prompt: '找到最佳點後，為什麼有時還看得到一段殘差？',
      answer: '如果目標在直線外，兩者之間至少隔著一段垂直距離。調 t 只會讓候選點沿著直線移動。',
    },
    sources: [
      {label: 'Gilbert Strang《Introduction to Linear Algebra》第 5 版 §§4.2–4.3，頁 206–209、219–220', note: '參考直線上的投影係數、殘差正交與平方長度分解。候選向量與比較題為本站自編。'},
      {label: 'MIT 18.06SC｜Projection Matrices and Least Squares，Problems 16.2–16.4', href: 'https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/33fdb9f7b7787e26752169e249def994_MIT18_06SCF11_Ses2.3prob.pdf', note: '參考比較目標在欄空間內、外時的殘差，改成一維候選空間的操作。'},
    ],
  },
];
