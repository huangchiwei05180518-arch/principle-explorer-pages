'use strict';
const items = [
  { id: 11, name: '外套', ready: false },
  { id: 22, name: '飲用水', ready: false },
  { id: 33, name: '筆記本', ready: false }
];
const list = document.getElementById('items');
const summary = document.getElementById('summary');
const notice = document.getElementById('notice');
const undo = document.getElementById('undo');
let lastRemoved = null;
let nextId = 34;
const nameInput = document.getElementById('name');
const feedback = document.getElementById('feedback');
function addItem() {
  const result = validateName(nameInput.value, items);
  if (result.ok === false) {
    feedback.textContent = result.message;
    nameInput.setAttribute('aria-invalid', 'true');
    nameInput.focus();
    return;
  }
  feedback.textContent = '已加入 ' + result.name;
  nameInput.setAttribute('aria-invalid', 'false');
  items.push({ id: nextId, name: result.name, ready: false });
  nextId = nextId + 1;
  lastRemoved = null;
  render();
  nameInput.value = '';
  notice.textContent = '新增成功；先前的復原紀錄已清除。';
  nameInput.focus();
}
document.getElementById('add').addEventListener('click', addItem);
function updateSummary() {
  let ready = 0;
  for (const item of items) { if (item.ready) { ready = ready + 1; } }
  summary.textContent = '已準備 ' + ready + ' / ' + items.length + ' 項。';
  if (items.length === 0) { summary.textContent = '清單目前沒有物品；可新增或復原最後一項。'; }
}
function render() {
  list.replaceChildren();
  for (const item of items) {
    const li = document.createElement('li');
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = item.ready;
    const text = document.createElement('span');
    text.textContent = item.name + '（ID ' + item.id + '）';
    label.append(checkbox, text);
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'remove-' + item.id;
    button.textContent = '移除 ' + item.name;
    button.addEventListener('click', function () { removeItem(item.id); });
    checkbox.addEventListener('change', function () {
      item.ready = checkbox.checked;
      updateSummary();
    });
    li.append(label, button);
    list.append(li);
  }
  undo.disabled = lastRemoved === null;
  updateSummary();
}
function removeItem(id) {
  const result = removeById(items, id);
  if (result === null) { return; }
  lastRemoved = result;
  render();
  notice.textContent = '已移除' + result.item.name + '。可復原最近一次移除。';
  let target = items[result.index];
  if (target === undefined) { target = items[result.index - 1]; }
  if (target === undefined) { undo.focus(); }
  else { document.getElementById('remove-' + target.id).focus(); }
}
function undoRemoval() {
  if (lastRemoved === null) { return; }
  const item = lastRemoved.item;
  items.splice(lastRemoved.index, 0, item);
  lastRemoved = null;
  render();
  notice.textContent = '已復原' + item.name + '，原本的勾選狀態也保留。';
  document.getElementById('remove-' + item.id).focus();
}
undo.addEventListener('click', undoRemoval);
render();
