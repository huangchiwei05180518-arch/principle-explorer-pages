(() => {
  'use strict';
  const group = document.getElementById('tf-view'), read = document.getElementById('tf-read');
  if (!group || !read) return;
  const slices = group.parentElement.querySelectorAll('[data-slice]');
  const lines = {
    bare: '目前沒有著色。請先猜：到 3% 與到各自斷裂時，兩次領先者會相同嗎？',
    part: '只累積到應變 3%：丙 8.50，丁 4.00 MJ/m³。丙已到終點，丁還沒有。',
    all: '各自拉到斷裂：丙仍是 8.50；丁再增加 10.50，合計 14.50 MJ/m³。'
  };
  const show = () => {
    const item=group.querySelector('input:checked');
    if (!item || !Object.hasOwn(lines,item.value)) return;
    const mode=item.value;
    for (const el of slices) el.toggleAttribute('hidden', mode==='bare' || (el.dataset.slice==='late' && mode!=='all'));
    read.textContent=lines[mode];
  };
  group.addEventListener('change',show); show(); group.hidden=false;
})();
