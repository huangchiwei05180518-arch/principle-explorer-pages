const slope = document.getElementById('conics-slope');
const line = document.getElementById('conics-line');
const dot = document.getElementById('conics-dot');
const pointLabel = document.getElementById('conics-q');
const readout = document.getElementById('conics-readout');
const description = document.getElementById('conics-desc');

function fraction(numerator, denominator) {
  let a = Math.abs(numerator);
  let b = denominator;
  while (b) [a, b] = [b, a % b];
  const n = numerator / a;
  const d = denominator / a;
  return d === 1 ? String(n) : n + '/' + d;
}

slope.disabled = false;
slope.addEventListener('change', () => {
  const vertical = slope.value === 'vertical';
  dot.style.display = vertical ? 'none' : '';
  pointLabel.style.display = vertical ? 'none' : '';
  if (vertical) {
    line.setAttribute('x1', '122');
    line.setAttribute('x2', '122');
    line.setAttribute('y1', '8');
    line.setAttribute('y2', '207');
    readout.textContent = '只有 A＝(−1, 0)';
    description.textContent = 'The vertical tangent meets the unit circle only at A, negative one, zero.';
    return;
  }
  const [a,b] = slope.value.split(',').map(Number);
  const den = a * a + b * b;
  const x = b * b - a * a;
  const y = 2 * a * b;
  const cx = 200 + 78 * x / den;
  const cy = 108 - 78 * y / den;
  const rise = 312 * a / b;
  line.setAttribute('x1', '-190');
  line.setAttribute('x2', '434');
  line.setAttribute('y1', String(108 + rise));
  line.setAttribute('y2', String(108 - rise));
  dot.setAttribute('cx', String(cx));
  dot.setAttribute('cy', String(cy));
  pointLabel.setAttribute('x', String(cx + 10));
  pointLabel.setAttribute('y', String(cy < 60 ? cy + 21 : cy - 7));
  const coordinates = '(' + fraction(x,den) + ', ' + fraction(y,den) + ')';
  readout.textContent = 'Q＝' + coordinates;
  description.textContent = 'The line passes through A and reaches Q at ' + coordinates + '.';
});
