'use strict';
const coatInput = document.getElementById('coat');
const waterInput = document.getElementById('water');
const result = document.getElementById('result');
const resetButton = document.getElementById('reset');
let coatReady = false;
let waterReady = false;
function render() {
  coatInput.checked = coatReady;
  waterInput.checked = waterReady;
  let count = 0;
  if (coatReady) { count = count + 1; }
  if (waterReady) { count = count + 1; }
  result.textContent = '已準備 ' + count + ' / 2 項。';
  if (count === 2) {
    result.textContent = result.textContent + ' 清單已全部勾選；出門前仍要確認天候。';
  }
}
function readSelection() {
  coatReady = coatInput.checked;
  waterReady = waterInput.checked;
  render();
}
function resetSelection() {
  coatReady = false;
  waterReady = false;
  render();
}
coatInput.addEventListener('change', readSelection);
waterInput.addEventListener('change', readSelection);
resetButton.addEventListener('click', resetSelection);
render();
