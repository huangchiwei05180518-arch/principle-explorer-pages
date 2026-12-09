import {runDeck} from "../spice-session.mjs";

const cases = {
  coupling: [
    ["same", "鄰線同向上升", 0],
    ["quiet", "鄰線保持低電位", 1],
    ["opposite", "鄰線反向下降", 2],
  ],
  sizing: [
    ["unit", "單位閘 · 4／3 fF", 39.6666666667],
    ["equal-effort", "等 effort · 6.60／21.81 fF", 17.2077089956],
  ],
};
const root = document.querySelector("#a4-workspace");
const select = root.querySelector("#a4-case");
const status = root.querySelector("#a4-status");
const chart = root.querySelector("svg");
const download = root.querySelector("#a4-deck");
const estimate = root.querySelector("#a4-estimate");
const delay = root.querySelector("#a4-delay");
const view = key => root.querySelector("#a4-" + key);
let experiment, latest = 0, fileUrl;
let queue = Promise.resolve();

const ready = fetch(new URL("decks.json", import.meta.url)).then(response => {
  if (!response.ok) throw Error("網表載入失敗");
  return response.json();
});
ready.catch(() => {});

function crossing(times, values, rising, after = 0) {
  for (let i = 1; i < times.length; i++) {
    const a = values[i - 1], b = values[i];
    if (times[i] < after) continue;
    if (rising ? a < .9 && b >= .9 : a > .9 && b <= .9) {
      return times[i - 1] + (times[i] - times[i - 1]) * (.9 - a) / (b - a);
    }
  }
  throw Error("缺少 0.9 V 交越點");
}

function draw(vectors, coupled, start, end) {
  const tMax = coupled ? 130 : 300;
  const yMin = coupled ? -.7 : -.1;
  const x = ps => 42 + (ps + 8) * 354 / (tMax + 8);
  const y = volts => 170 - (volts - yMin) * 155 / (2 - yMin);
  const line = (x1,y1,x2,y2,color,dash="") =>
    `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-dasharray="${dash}" fill="none"/>`;
  const label = (x,y,value) => `<text x="${x}" y="${y}" text-anchor="middle">${value}</text>`;
  let svg = line(42,15,42,170,"#657872") + line(42,170,396,170,"#657872");
  for (const v of [0,.9,1.8]) {
    svg += line(42,y(v),396,y(v),"#aab7b1",v===.9?"5 4":"") + label(21,y(v)+5,v);
  }
  for (const ps of coupled?[0,40,80,120]:[0,100,200,300]) {
    svg += line(x(ps),170,x(ps),175,"#657872") + label(x(ps),193,ps);
  }
  svg += label(409,194,"ps");
  const t = vectors.time;
  const series = [["v(a)","#566c79"],["v(y)","#087869"]];
  if (coupled) series.push(["v(n)","#aa4b28"]);
  for (const [key,color] of series) {
    const points = [];
    for (let i = 0; i < t.length; i += 2) {
      const ps = (t[i] - start) * 1e12;
      if (ps >= -8 && ps <= tMax) points.push(x(ps).toFixed(1)+","+y(vectors[key][i]).toFixed(1));
    }
    svg += `<polyline points="${points.join(" ")}" stroke="${color}" stroke-width="2.2" fill="none"/>`;
  }
  svg += `<circle cx="${x(0)}" cy="${y(.9)}" r="4" fill="#566c79"/><circle cx="${x((end-start)*1e12)}" cy="${y(.9)}" r="4" fill="#087869"/>`;
  chart.innerHTML = svg;
  chart.setAttribute("aria-label",`輸入與輸出的暫態波形。水平軸以輸入跨過半電源為零，輸出在 ${((end-start)*1e12).toFixed(2)} ps 跨過半電源。`);
}

function simulate() {
  const request = ++latest;
  const selected = cases[experiment].find(([key]) => key === select.value);
  const coupled = experiment === "coupling";
  const key = experiment + "-" + selected[0];
  delay.textContent = "—";
  estimate.textContent = coupled ? (Math.LN2 * 2 * (20 + 10 * selected[2])).toFixed(2) + " ps" : selected[2].toFixed(2);
  status.textContent = "正在重跑 ngspice";
  download.hidden = true;
  root.dispatchEvent(new CustomEvent("lab-deck", {bubbles:true,detail:null}));
  chart.replaceChildren();
  chart.setAttribute("aria-label","正在計算暫態波形");
  queue = queue.then(async () => {
    if (request !== latest) return;
    const deck = (await ready)[key];
    if (request !== latest) return;
    const wave = await runDeck(deck);
    if (request !== latest) return;
    const vectors = Object.fromEntries(wave.variableNames.map((name,i)=>[name,wave.data[i].values]));
    const start = crossing(vectors.time,vectors["v(a)"],true);
    const end = crossing(vectors.time,vectors["v(y)"],coupled,start);
    draw(vectors,coupled,start,end);
    delay.textContent = ((end-start)*1e12).toFixed(2) + " ps";
    status.textContent = "已更新輸入與輸出的 0.9 V 交越點";
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = URL.createObjectURL(new Blob([deck],{type:"text/plain"}));
    download.href = fileUrl;
    download.download = key+".cir";
    download.hidden = false;
    root.dispatchEvent(new CustomEvent("lab-deck", {bubbles:true,detail:deck}));
  }).catch(() => {
    if (request === latest) status.textContent = "模擬失敗。可切換條件或重新整理後再試。";
  });
}

function showExperiment() {
  const target = document.querySelector("#experiment").value;
  if (!Object.hasOwn(cases, target)) return;
  experiment = target;
  const coupled = experiment === "coupling";
  view("experiment-title").textContent = coupled ? "鄰線耦合" : "分支路徑尺寸";
  view("estimate-label").textContent = coupled ? "手算延遲" : "邏輯努力延遲（正規化）";
  view("note").textContent = coupled
    ? "固定驅動 2 kΩ、對地 20 fF、耦合 10 fF。橘線是鄰線。手算用 0、1、2 倍耦合負載，實際斜率不同時會有差距。"
    : "兩種尺寸使用同一個 96 fF 末端負載，分支以等值電容表示。手算採邏輯努力模型，SPICE 用 Level 1 教學電晶體模型。";
  root.querySelector(".neighbor").hidden = !coupled;
  select.replaceChildren(...cases[experiment].map(([key,label])=>new Option(label,key)));
  select.disabled = false;
  simulate();
}
select.addEventListener("change",simulate);
export {showExperiment as update};
