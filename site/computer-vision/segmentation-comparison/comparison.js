const photo = document.querySelector("#coin-photo");
const canvas = document.querySelector("#coin-overlay");
const context = canvas.getContext("2d", { willReadFrequently: true });
const threshold = document.querySelector("#coin-threshold");
const level = document.querySelector("#coin-level");
const methods = document.querySelector("#coin-methods");
const controls = document.querySelector("#coin-controls");
const toggle = document.querySelector("#coin-toggle");
const status = document.querySelector("#coin-status");
const methodButtons = [...methods.querySelectorAll("[data-method]")];
const settings = [...controls.querySelectorAll("[data-setting]")];
const choiceButtons = [...controls.querySelectorAll("[data-choice]")];

function otsu(gray) {
  const histogram = new Uint32Array(256);
  let total = 0;
  for (const value of gray) {
    histogram[value]++;
    total += value;
  }
  let earlier = 0, subtotal = 0, best = -1, cutoff = 0;
  for (let value = 0; value < 255; value++) {
    earlier += histogram[value];
    subtotal += value * histogram[value];
    const later = gray.length - earlier;
    if (!earlier || !later) continue;
    const difference = subtotal / earlier - (total - subtotal) / later;
    const score = earlier * later * difference ** 2;
    if (score > best) {
      best = score;
      cutoff = value;
    }
  }
  return cutoff;
}

function unpack(runs, length) {
  const labels = new Uint8Array(length);
  let start = 0;
  for (let i = 0; i < runs.length; i += 2) {
    const end = start + runs[i + 1];
    labels.fill(runs[i], start, end);
    start = end;
  }
  if (start !== length) throw new Error("Unexpected mask dimensions");
  return labels;
}

const shades = [null, [32, 220, 172], [255, 179, 83], [255, 248, 225]];
const summaries = {
  waterOne: "一顆種子。相接的硬幣共用同一個標籤。",
  waterTwo: "兩顆種子。青色、橙色各是一區，白線標出兩區交界。",
  cutBoth: "兩枚中央硬幣共用青色前景。＋ 是前景標記，× 是背景標記。",
  cutWrong: "右幣的 × 把周圍一小塊固定成背景，右幣中央出現一個洞。",
};

function drawMarker([x, y], foreground) {
  context.save();
  context.translate(x, y);
  context.beginPath();
  context.arc(0, 0, 6, 0, Math.PI * 2);
  context.fillStyle = "#142625";
  context.fill();
  if (!foreground) context.rotate(Math.PI / 4);
  context.beginPath();
  context.moveTo(-3, 0);
  context.lineTo(3, 0);
  context.moveTo(0, -3);
  context.lineTo(0, 3);
  context.strokeStyle = "#fff8df";
  context.lineWidth = 1.6;
  context.stroke();
  context.restore();
}

async function setup() {
  await photo.decode();
  context.drawImage(photo, 0, 0);
  const { width, height } = canvas;
  const original = context.getImageData(0, 0, width, height);
  const pixels = original.data;
  const gray = Uint8Array.from({ length: width * height }, (_, i) =>
    (77 * pixels[4 * i] + 150 * pixels[4 * i + 1] + 29 * pixels[4 * i + 2] + 128) >> 8);
  const response = await fetch(new URL("masks.json", import.meta.url));
  if (!response.ok) throw new Error("Mask data could not be loaded");
  const { markers, masks } = await response.json();
  const labels = Object.fromEntries(Object.entries(masks).map(([name, runs]) => [name, unpack(runs, gray.length)]));
  const automaticLevel = otsu(gray);
  const darkest = gray.reduce((a, b) => Math.min(a, b), 255);
  const brightest = gray.reduce((a, b) => Math.max(a, b), 0);
  let method = "threshold";
  let showOriginal = false;
  const choices = { watershed: "waterOne", graphCut: "cutBoth" };

  function render() {
    const choice = choices[method];
    const cutoff = Number(threshold.value);
    const overlay = new ImageData(new Uint8ClampedArray(pixels), width, height);
    for (let i = 0; i < gray.length; i++) {
      const shade = shades[choice ? labels[choice][i] : Number(gray[i] <= cutoff)];
      if (!shade) continue;
      for (let channel = 0; channel < 3; channel++) {
        overlay.data[4 * i + channel] = .53 * pixels[4 * i + channel] + .47 * shade[channel];
      }
    }
    context.putImageData(overlay, 0, 0);
    if (method === "watershed") {
      drawMarker(markers.left, true);
      if (choice === "waterTwo") drawMarker(markers.right, true);
    }
    if (method === "graphCut") {
      drawMarker(markers.left, true);
      drawMarker(markers.right, choice === "cutBoth");
      markers.background.forEach(point => drawMarker(point, false));
    }
    canvas.hidden = showOriginal;
    toggle.setAttribute("aria-pressed", String(showOriginal));
    level.value = threshold.value;
    status.textContent = showOriginal ? "原圖。中央兩枚硬幣的邊緣相接。"
      : choice ? summaries[choice]
        : cutoff < darkest ? "沒有像素低於這個門檻。"
        : cutoff >= brightest ? "所有像素都被選為前景。"
        : cutoff < automaticLevel ? "青色是前景。留意銀幣上還有哪些反光沒有被選進來。"
          : "青色是前景。留意銀幣的反光，以及上緣被一起選進來的其他硬幣。";
    for (const button of methodButtons) button.setAttribute("aria-pressed", String(button.dataset.method === method));
    for (const setting of settings) setting.hidden = setting.dataset.setting !== method;
    for (const button of choiceButtons) button.setAttribute("aria-pressed", String(button.dataset.choice === choice));
  }

  threshold.value = automaticLevel;
  threshold.addEventListener("input", () => { showOriginal = false; render(); });
  document.querySelector("#coin-otsu").addEventListener("click", () => {
    threshold.value = automaticLevel;
    showOriginal = false;
    render();
  });
  toggle.addEventListener("click", () => { showOriginal = !showOriginal; render(); });
  methods.addEventListener("click", event => {
    const button = event.target.closest("[data-method]");
    if (!button) return;
    method = button.dataset.method;
    showOriginal = false;
    render();
  });
  controls.addEventListener("click", event => {
    const button = event.target.closest("[data-choice]");
    if (!button) return;
    choices[method] = button.dataset.choice;
    showOriginal = false;
    render();
  });
  methods.hidden = false;
  controls.hidden = false;
  render();
}

setup().catch(error => {
  document.querySelector("#coin-error").hidden = false;
  console.error(error);
});

