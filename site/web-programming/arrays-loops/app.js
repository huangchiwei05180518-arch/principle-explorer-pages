'use strict';
const items = [
  { name: '外套', ready: false },
  { name: '飲用水', ready: false },
  { name: '筆記本', ready: false }
];
const list = document.getElementById('items');
const summary = document.getElementById('summary');
const controls = [];
function render() {
  let count = 0;
  for (const control of controls) {
    control.input.checked = control.item.ready;
    if (control.item.ready) { count = count + 1; }
  }
  summary.textContent = '已準備 ' + count + ' / ' + items.length + ' 項。';
  if (count === items.length) { summary.textContent += ' 清單已全部勾選。'; }
}
for (const item of items) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  const name = document.createElement('span');
  name.textContent = item.name;
  label.append(input, name);
  list.append(label);
  controls.push({ item: item, input: input });
  input.addEventListener('change', function () {
    item.ready = input.checked;
    render();
  });
}
function reset() {
  for (const item of items) { item.ready = false; }
  render();
}
document.getElementById('reset').addEventListener('click', reset);
render();
