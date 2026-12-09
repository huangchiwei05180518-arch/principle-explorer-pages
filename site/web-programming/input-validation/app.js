'use strict';
const names = ['外套', '飲用水'];
const input = document.getElementById('name');
const message = document.getElementById('message');
const list = document.getElementById('list');
function appendName(name) {
  const li = document.createElement('li');
  li.textContent = name;
  list.append(li);
}
function addName() {
  const result = validateName(input.value, names);
  if (result.ok === false) {
    message.textContent = result.message;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  names.push(result.name);
  appendName(result.name);
  input.value = '';
  input.setAttribute('aria-invalid', 'false');
  message.textContent = '已加入「' + result.name + '」，目前共 ' + names.length + ' 項。';
  input.focus();
}
function resetNames() {
  names.length = 0;
  names.push('外套', '飲用水');
  list.replaceChildren();
  for (const name of names) { appendName(name); }
  input.value = '';
  input.setAttribute('aria-invalid', 'false');
  message.textContent = '已清除自訂項目，保留外套與飲用水。';
}
for (const name of names) { appendName(name); }
document.getElementById('add').addEventListener('click', addName);
document.getElementById('reset').addEventListener('click', resetNames);
