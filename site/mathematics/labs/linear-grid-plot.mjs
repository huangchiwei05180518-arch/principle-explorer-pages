const paper = '#111e2a';
const originalGrid = '#293c4b';
const transformedGrid = '#3d7075';
const highlight = '#f8d99a';
const columnColors = ['#ff9e75', '#75e1d2'];
const manim = {
  paper: '#0f1b26', grid: '#2c4152', axes: '#64798a', projected: '#4a8a94ba',
  reference: '#a6baca', highlight: '#ffe0a1', fill: '#ffe0a13d', columns: ['#ffae80', '#79e3d2'],
};
const square = [[0, 0], [1, 0], [1, 1], [0, 1]];
const meshStart = -.25;
const meshEnd = 1.25;
const meshLines = [meshStart, 0, .5, 1, meshEnd];

function segment(ctx, from, to) {
  ctx.moveTo(...from);
  ctx.lineTo(...to);
}

function arrow(ctx, origin, end, color, label, side, weight, background) {
  const dx = end[0] - origin[0];
  const dy = end[1] - origin[1];
  const length = Math.hypot(dx, dy);
  if (length < 3) return;
  const ux = dx / length;
  const uy = dy / length;
  const head = Math.min(10, length / 2);
  const nx = -uy;
  const ny = ux;
  ctx.beginPath();
  segment(ctx, origin, end);
  ctx.lineWidth = weight;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(...end);
  const halfWidth = head * (weight > 3 ? .57 : .42);
  for (const sign of [-1, 1]) {
    ctx.lineTo(end[0] - head * ux + sign * halfWidth * nx,
      end[1] - head * uy + sign * halfWidth * ny);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  const x = end[0] - 5 * ux + side * 13 * nx;
  const y = end[1] - 5 * uy + side * 13 * ny;
  ctx.font = '650 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = background;
  ctx.strokeText(label, x, y);
  ctx.fillText(label, x, y);
}

function viewBox(width, height, corners, coefficientLimit) {
  if (coefficientLimit) {
    // Each output coordinate sums two products. This bound also covers interpolation.
    const radius = Math.max(1, 2 * coefficientLimit * meshEnd);
    return {
      origin: [width / 2, height / 2],
      scale: Math.max(1, Math.min(width, height) - 16) / (2 * radius),
    };
  }
  const left = Math.min(-2, ...corners.map(([x]) => x - .6));
  const right = Math.max(3.7, ...corners.map(([x]) => x + .6));
  const bottom = Math.min(-1.3, ...corners.map(([, y]) => y - .6));
  const top = Math.max(3.7, ...corners.map(([, y]) => y + .6));
  const scale = Math.min(width / (right - left), height / (top - bottom));
  return { origin: [(width - scale * (left + right)) / 2, (height + scale * (top + bottom)) / 2], scale };
}

export function drawLinearGrid(ctx, width, height, [a, b, c, d], coefficientLimit = 0) {
  const scene = coefficientLimit > 0;
  const transform = ([x, y]) => [a * x + b * y, c * x + d * y];
  const corners = square.map(transform);
  const { origin, scale } = viewBox(width, height, corners, coefficientLimit);
  const toScreen = ([x, y]) => [origin[0] + scale * x, origin[1] - scale * y];
  const mapped = point => toScreen(transform(point));
  const background = scene ? manim.paper : paper;
  const edge = scene ? manim.highlight : highlight;
  const columns = scene ? manim.columns : columnColors;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  for (let x = origin[0] % scale; x < width; x += scale) segment(ctx, [x, 0], [x, height]);
  for (let y = origin[1] % scale; y < height; y += scale) segment(ctx, [0, y], [width, y]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = scene ? manim.grid : originalGrid;
  ctx.stroke();
  ctx.beginPath();
  segment(ctx, [0, origin[1]], [width, origin[1]]);
  segment(ctx, [origin[0], 0], [origin[0], height]);
  ctx.strokeStyle = scene ? manim.axes : '#566978';
  ctx.stroke();

  const zero = Math.max(...[a, b, c, d].map(Math.abs)) < .0001;
  const flat = Math.abs(a * d - b * c) < .0001;
  ctx.beginPath();
  if (scene) {
    if (!zero) for (const i of meshLines) {
      segment(ctx, mapped([i, meshStart]), mapped([i, meshEnd]));
      segment(ctx, mapped([meshStart, i]), mapped([meshEnd, i]));
    }
  } else if (flat && !zero) {
    const [x, y] = Math.hypot(a, c) >= Math.hypot(b, d) ? [a, c] : [b, d];
    const span = Math.max(width, height) / (scale * Math.hypot(x, y));
    segment(ctx, toScreen([-span * x, -span * y]), toScreen([span * x, span * y]));
  } else if (!flat) {
    for (let i = -5; i <= 5; i++) {
      segment(ctx, mapped([i, -8]), mapped([i, 8]));
      segment(ctx, mapped([-8, i]), mapped([8, i]));
    }
  }
  ctx.strokeStyle = scene ? manim.projected : transformedGrid;
  ctx.lineWidth = scene ? 1.55 : 1.35;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(...toScreen(square[0]));
  for (const point of square.slice(1)) ctx.lineTo(...toScreen(point));
  ctx.closePath();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = scene ? manim.reference : '#9aaeba';
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  if (zero) ctx.arc(...origin, 5, 0, 2 * Math.PI);
  else {
    ctx.moveTo(...toScreen(corners[0]));
    for (const point of corners.slice(1)) ctx.lineTo(...toScreen(point));
    ctx.closePath();
  }
  ctx.fillStyle = zero ? edge : scene ? manim.fill : '#f8d99a37';
  ctx.fill();
  ctx.lineWidth = scene ? 2.35 : 2;
  ctx.strokeStyle = edge;
  ctx.stroke();
  const sameDirection = scene && flat && a * b + c * d > 0;
  arrow(ctx, origin, toScreen([a, c]), columns[0], 'Ae₁', 1,
    sameDirection ? 6 : flat ? 4 : scene ? 3 : 2.5, background);
  arrow(ctx, origin, toScreen([b, d]), columns[1], 'Ae₂', -1, scene && !sameDirection ? 3 : 2.5, background);

  if (scene && !zero) {
    const zeroColumn = a === 0 && c === 0 ? 0 : b === 0 && d === 0 ? 1 : -1;
    if (zeroColumn >= 0) {
      ctx.beginPath();
      ctx.arc(...origin, 4.5, 0, 2 * Math.PI);
      ctx.lineWidth = 2;
      ctx.strokeStyle = columns[zeroColumn];
      ctx.stroke();
    }
  }
}
