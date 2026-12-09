import { drawLinearGrid } from './linear-grid-plot.mjs';

const colors = {
  primary: '#17685f', secondary: '#3e5f9c', accent: '#a85c28', muted: '#71837a', danger: '#a54134',
};
const tickLabel = value => String(Number(value.toPrecision(3)));

function line(ctx, x1, y1, x2, y2, stroke, width = 1, dashed = false) {
  ctx.beginPath();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.setLineDash(dashed ? [5, 4] : []);
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function labels(ctx, width, height, plot) {
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#38554a';
  ctx.textAlign = 'center';
  if (plot.xLabel) ctx.fillText(plot.xLabel, width / 2, height - 8, width - 10);
  if (plot.yLabel) {
    ctx.textAlign = 'left';
    ctx.fillText(plot.yLabel, 7, 15, width - 14);
  }
}

function plane(ctx, plot, width, height) {
  const [xmin, xmax, ymin, ymax] = plot.range;
  const frame = { left: 48, right: width - 15, top: 24, bottom: height - 40 };
  if (!plot.xLabel && !plot.yLabel && plot.hideGrid) Object.assign(frame, { left: 18, right: width - 18, top: 16, bottom: height - 16 });
  const xSpan = xmax - xmin;
  const ySpan = ymax - ymin;
  let xScale = (frame.right - frame.left) / xSpan;
  let yScale = (frame.bottom - frame.top) / ySpan;
  if (plot.equalScale) {
    const scale = Math.min(xScale, yScale);
    frame.left += (xScale - scale) * xSpan / 2;
    frame.right -= (xScale - scale) * xSpan / 2;
    frame.top += (yScale - scale) * ySpan / 2;
    frame.bottom -= (yScale - scale) * ySpan / 2;
    xScale = yScale = scale;
  }
  const x = value => frame.left + (value - xmin) * xScale;
  const y = value => frame.bottom - (value - ymin) * yScale;
  const axis = '#637c71';
  const grid = '#e0e8e0';
  if (!plot.hideGrid) {
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#38554a';
    ctx.textAlign = 'center';
    const xStep = plot.xStep ?? xSpan / 4;
    const yStep = plot.yStep ?? ySpan / 4;
    const xLabelGap = Math.max(1, Math.ceil(24 / (xScale * xStep)));
    for (let i = Math.ceil(xmin / xStep); i * xStep <= xmax + 1e-10; i++) {
      const v = i * xStep;
      const xp = x(v);
      line(ctx, xp, frame.top, xp, frame.bottom, i === 0 ? axis : grid);
      if (i % xLabelGap === 0) ctx.fillText(tickLabel(v), xp, frame.bottom + 15);
    }
    ctx.textAlign = 'right';
    const yLabelGap = Math.max(1, Math.ceil(14 / (yScale * yStep)));
    for (let i = Math.ceil(ymin / yStep); i * yStep <= ymax + 1e-10; i++) {
      const v = i * yStep;
      const yp = y(v);
      line(ctx, frame.left, yp, frame.right, yp, i === 0 ? axis : grid);
      if (i % yLabelGap === 0) ctx.fillText(tickLabel(v), frame.left - 6, yp + 4);
    }
    line(ctx, frame.left, frame.bottom, frame.right, frame.bottom, axis);
    line(ctx, frame.left, frame.top, frame.left, frame.bottom, axis);
  }
  for (const { from, to, tone, dashed } of plot.segments ?? []) {
    line(ctx, x(from[0]), y(from[1]), x(to[0]), y(to[1]), colors[tone] ?? colors.primary, tone === 'muted' ? 1.35 : 2.1, dashed);
  }
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const point of plot.points ?? []) {
    const xp = x(point.x);
    const yp = y(point.y);
    ctx.fillStyle = colors[point.tone] ?? colors.primary;
    ctx.beginPath();
    ctx.arc(xp, yp, 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (point.label) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      const labelY = yp - 8 < 12 ? yp + 17 : yp - 8;
      ctx.strokeText(point.label, xp, labelY);
      ctx.fillText(point.label, xp, labelY);
    }
  }
}

function bars(ctx, plot, width, height) {
  const left = 47;
  const right = width - 12;
  const top = 29;
  const bottom = height - 41;
  const rawMax = Math.max(...plot.values, 1e-8);
  const scaleBase = 10 ** Math.floor(Math.log10(rawMax));
  const axisMax = Math.ceil(rawMax / scaleBase * 2) / 2 * scaleBase;
  const slot = (right - left) / plot.values.length;
  const x = i => left + (i + .5) * slot;
  const y = value => bottom - value / axisMax * (bottom - top);
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const value = axisMax * i / 4;
    line(ctx, left, y(value), right, y(value), i ? '#e0e8e0' : '#637c71');
    ctx.fillStyle = '#38554a';
    ctx.fillText(tickLabel(value), left - 6, y(value) + 4);
  }
  const labelGap = Math.max(1, Math.ceil(24 / slot));
  ctx.textAlign = 'center';
  plot.values.forEach((value, index) => {
    ctx.fillStyle = colors[plot.tones?.[index]] ?? colors.primary;
    ctx.fillRect(x(index) - slot * .38, y(value), slot * .76, bottom - y(value));
    if (index % labelGap === 0) {
      ctx.fillStyle = '#38554a';
      ctx.fillText(plot.labels[index], x(index), bottom + 15, Math.max(slot, 22));
    }
  });
  if (Number.isFinite(plot.reference)) line(ctx, x(plot.reference), top, x(plot.reference), bottom, colors.danger, 2, true);
}

export function plotFigure(plot, { scene = false } = {}) {
  const figure = document.createElement('figure');
  figure.className = 'lab-plot';
  const isLinearGrid = plot.kind === 'linear-grid';
  if (isLinearGrid) figure.dataset.plotKind = plot.kind;
  const caption = document.createElement('figcaption');
  const title = document.createElement('strong');
  const description = document.createElement('span');
  caption.append(title, description);
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  figure.append(canvas, caption);
  let matrix = plot.matrix;
  let frameId = 0;
  function describe() {
    title.textContent = plot.title;
    description.textContent = plot.description;
    canvas.setAttribute('aria-label', `${plot.title}。${plot.description}`);
  }
  describe();
  function draw() {
    const frame = canvas.getBoundingClientRect();
    if (!frame.width || !frame.height) return;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    const width = Math.round(frame.width * ratio);
    const height = Math.round(frame.height * ratio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (isLinearGrid) {
      drawLinearGrid(ctx, frame.width, frame.height, matrix, scene ? plot.coefficientLimit : 0);
      return;
    }
    ctx.clearRect(0, 0, frame.width, frame.height);
    if (plot.kind === 'bar') bars(ctx, plot, frame.width, frame.height);
    else plane(ctx, plot, frame.width, frame.height);
    labels(ctx, frame.width, frame.height, plot);
  }
  function dispose() {
    cancelAnimationFrame(frameId);
    frameId = 0;
  }
  function update(next, animate = true) {
    if (next.matrix.every((value, index) => value === plot.matrix[index])) return;
    dispose();
    plot = next;
    describe();
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      matrix = next.matrix;
      draw();
      return;
    }
    const from = matrix;
    let start;
    function step(now) {
      start ??= now;
      const t = Math.min(1, (now - start) / 520);
      const eased = t * t * (3 - 2 * t);
      matrix = next.matrix.map((value, i) => from[i] + (value - from[i]) * eased);
      draw();
      frameId = t < 1 ? requestAnimationFrame(step) : 0;
    }
    frameId = requestAnimationFrame(step);
  }
  return { figure, canvas, draw, dispose, update: isLinearGrid ? update : undefined };
}
