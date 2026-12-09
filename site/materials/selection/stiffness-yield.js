(() => {
  'use strict';
  const controls = document.getElementById('guide-controls');
  const low = document.getElementById('guide-low');
  const high = document.getElementById('guide-high');
  const read = document.getElementById('guide-reading');
  if (!controls || !low || !high || !read) return;
  const update = () => {
    const selected = controls.querySelector('input:checked');
    if (!selected) return;
    const highLoad = selected.value === 'high';
    low.toggleAttribute('hidden', highLoad);
    high.toggleAttribute('hidden', !highLoad);
    read.textContent = highLoad
      ? '160 MPa 水平讀數：甲 0.52%，乙 0.32%（均未卸載）。'
      : '80 MPa 水平讀數：甲 0.08%，乙 0.16%（均未卸載）。';
  };
  controls.addEventListener('change', update);
  update();
  controls.hidden = false;
})();
