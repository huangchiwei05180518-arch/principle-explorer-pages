// Native inputs are progressive enhancement. The complete worked solutions stay
// in <details> in the HTML even when the module or the shared shell fails.
export const choices = {
  add: '5 ＋ 5 數的是兩批各 5 個。但第四輪是 49 批、每批 49 個，不是兩批相加。再想想要換小的是哪些因數。',
  product: '對。49 × 49 兩邊的 49 都能換成 5。5 × 5 = 25，再圈走兩組 11，餘 3。',
  keep: '餘 5 描述的是第二輪。再走兩輪後，每個點都變成 49 個，點數又乘了 49，不能直接照抄舊餘數。'
};
const cells = new Map([[8,4],[4,16],[2,4],[1,2]]);
export function describeTiles(selected) {
  const picked = [...cells.keys()].filter(k => selected.includes(k));
  const sum = picked.reduce((a,b) => a + b, 0);
  if (!picked.length) return {ready:false, sentence:'尚未選列。'};
  const delta = 11 - sum;
  const ledger = picked.join(' ＋ ') + (picked.length > 1 ? ' = '+sum : '') + ' 輪';
  if(delta !== 0) return {ready:false, sentence:ledger+'。'+(delta>0?'還少 '+delta+' 輪。':'多了 '+(-delta)+' 輪。')};
  return {ready:true, sentence:ledger+'，剛好。要乘的餘數是 '+picked.map(k=>cells.get(k)).join(' × ')+'。'};
}
export function judgeRemainder(value, ready) {
  if (!value) return '';
  if (!ready) return '先讓選取的輪數合計為 11，再核對這個餘數。';
  return ({
    '8':'你可能只乘了一個 4。第 2 輪、第 8 輪各貢獻一個因數；就算兩個餘數都等於 4，也要各乘一次。',
    '10':'4 ＋ 4 ＋ 2 得到 10，但相加的是輪數，不是餘數。請把三個餘數相乘後再分組。',
    '14':'對。4 × 4 × 2 = 32 = 18 ＋ 14，所以最後餘 14 個。'
  })[value] || '';
}
export function mount(root) {
  const one=sel=>root.querySelector(sel);
  const warm=one('#warmup'), practice=one('#practice-ui');
  if (!warm || !practice) return;
  function renderWarm() {
    const answer=warm.querySelector('input:checked')?.value;
    one('#warm-message').textContent=choices[answer] || '';
  }
  function renderPractice() {
    const selected=[...practice.querySelectorAll('input[name="tile"]:checked')].map(el=>Number(el.value));
    const state=describeTiles(selected);
    const picked=practice.querySelector('input[name="transfer"]:checked')?.value;
    const message=judgeRemainder(picked,state.ready);
    const tileOutput=one('#tile-message'), resultOutput=one('#transfer-message');
    if (tileOutput.textContent!==state.sentence) tileOutput.textContent=state.sentence;
    if (resultOutput.textContent!==message) resultOutput.textContent=message;
  }
  warm.addEventListener('change',renderWarm);
  practice.addEventListener('change',renderPractice);
  renderWarm();renderPractice();
  warm.hidden=false;practice.hidden=false;
}
if(typeof document!=='undefined') mount(document);
