import { labs } from "../mathematics/labs/modules/coding-theory.mjs";

function setupLattice(panel) {
  const controls = panel.querySelector(".home-demo-controls");
  const buttons = [...controls.querySelectorAll("[data-shift]")];
  const movingRow = panel.querySelector("[data-moving-atoms]");
  const observation = panel.querySelector("[data-demo-observation]");
  const descriptions = [
    "兩排回到原位。",
    "移 0.20 nm，A 對上 B，原子種類不同。",
    "移 0.40 nm，A 對上 A、B 對上 B，圖樣再次重合。",
  ];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const steps = Number(button.dataset.shift);
      movingRow.style.setProperty("--shift", 68 * steps + "px");
      for (const choice of buttons) choice.setAttribute("aria-pressed", String(choice === button));
      observation.textContent = descriptions[steps];
    });
  }
  controls.hidden = false;
}

function setupHamming(panel) {
  const lab = labs.find(item => item.slug === "hamming-miscorrection");
  const sent = lab.controls.find(control => control.id === "sent").default;
  const buttons = [...panel.querySelectorAll("[data-feature-flips]")];
  const decodedBits = [...panel.querySelector("[data-feature-decoded]").children];
  const output = panel.querySelector("[data-feature-result]");
  const sentWord = panel.querySelector("[data-feature-sent]");
  for (const digit of sent) {
    const bit = document.createElement("span");
    bit.textContent = digit;
    sentWord.append(bit);
  }

  function show(button) {
    const flips = Number(button.dataset.featureFlips);
    const { hamming } = lab.evaluate({ sent, flips });
    for (const choice of buttons) choice.setAttribute("aria-pressed", String(choice === button));
    decodedBits.forEach((bit, index) => {
      bit.textContent = hamming.decoded[index];
      bit.toggleAttribute("data-corrected", hamming.correction === index + 1);
    });
    const outcome = hamming.decoded === sent ? "已還原原碼字" : "結果和原碼字不同";
    output.textContent = `解碼器翻第 ${hamming.correction} 位，${outcome}。`;
  }

  for (const button of buttons) button.addEventListener("click", () => show(button));
  show(buttons[0]);
}

function setupPixels(panel) {
  const buttons = [...panel.querySelectorAll("[data-feature-neighbors]")];
  const grid = panel.querySelector("[data-feature-grid]");
  const lastCell = grid.lastElementChild;
  const output = panel.querySelector("[data-feature-result]");
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const diagonal = button.dataset.featureNeighbors === "8";
      for (const choice of buttons) choice.setAttribute("aria-pressed", String(choice === button));
      grid.toggleAttribute("data-connected", diagonal);
      lastCell.textContent = diagonal ? "1" : "2";
      output.textContent = diagonal ? "允許走對角，兩個像素連成 1 群。" : "只能跨共用的邊，兩個像素分成 2 群。";
    });
  }
}

function initialFeature(entries, latest, localDay) {
  const daily = localDay % entries.length;
  if (!latest.length) return daily;

  const key = "principle-lab-feature-release";
  const release = JSON.stringify(latest);
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (saved?.release === release && saved.day !== localDay) return daily;
    if (saved?.release !== release) localStorage.setItem(key, JSON.stringify({ release, day: localDay }));
  } catch {
    return daily;
  }
  const featured = entries.findIndex(entry => entry.href === latest[localDay % latest.length]);
  return featured === -1 ? daily : featured;
}

export function setupHomeFeature(localDay, onChange) {
  const root = document.querySelector("[data-home-feature]");
  const generated = root.querySelector(".home-feature-generated");
  const preview = generated.querySelector("[data-feature-preview]");
  const summary = generated.querySelector("[data-feature-summary]");
  const reading = generated.querySelector("[data-feature-reading]");
  const heading = root.querySelector("#home-feature-title");
  const content = root.querySelector("#home-feature-content");
  const toggle = root.querySelector("[data-home-feature-toggle]");
  const next = root.querySelector("[data-home-feature-next]");
  const status = root.querySelector("[data-home-feature-status]");
  const lattice = root.querySelector("#lattice-demo");
  const panels = [...root.querySelectorAll("[data-home-feature-panel]")].filter(panel => panel !== generated);
  const builtIn = panels.map(panel => ({
    panel, title: panel.dataset.homeFeaturePanel,
    href: panel.querySelector("[data-feature-reading]").pathname,
  }));
  const routes = new Set(builtIn.map(entry => entry.href));
  const catalogue = JSON.parse(root.querySelector("[data-home-feature-catalogue]").textContent);
  const entries = [...builtIn, ...catalogue.labs.filter(entry => !routes.has(entry.href))];
  const latticeIndex = panels.indexOf(lattice);
  const compact = matchMedia("(max-width: 760px)");
  const opensLattice = location.hash === "#lattice-demo";
  let index = opensLattice ? latticeIndex : initialFeature(entries, catalogue.latest, localDay);
  let expanded = opensLattice;
  let request = 0;
  let previewRequest;
  let disposePreview;

  setupLattice(lattice);
  setupHamming(root.querySelector("[data-feature-hamming]"));
  setupPixels(root.querySelector("[data-feature-pixels]"));

  async function showPreview([course, slug], ticket) {
    try {
      const [{ mountLabPreview }, { labs: models }] = await Promise.all([
        import("../mathematics/labs/lab.mjs"),
        import(`../mathematics/labs/modules/${course}.mjs`),
      ]);
      if (ticket !== request) return;
      if (content.hidden) {
        previewRequest = undefined;
        return;
      }
      const model = models.find(item => item.slug === slug);
      if (!model) {
        summary.hidden = false;
        return;
      }
      preview.hidden = false;
      disposePreview = mountLabPreview(preview, model);
    } catch {
      if (ticket === request) {
        preview.hidden = true;
        summary.hidden = false;
      }
    }
  }

  function mountVisiblePreview() {
    const model = entries[index].model;
    if (content.hidden || !model || previewRequest === request) return;
    previewRequest = request;
    void showPreview(model, request);
  }

  function updateVisibility() {
    const open = !compact.matches || expanded;
    content.hidden = !open;
    root.toggleAttribute("data-feature-expanded", open);
    toggle.hidden = !compact.matches;
    toggle.textContent = open ? "收合" : "試玩";
    toggle.setAttribute("aria-expanded", String(open));
  }

  function show() {
    const entry = entries[index];
    request++;
    disposePreview?.();
    disposePreview = undefined;
    preview.replaceChildren();
    preview.hidden = true;
    panels.forEach(panel => { panel.hidden = panel !== entry.panel; });
    generated.hidden = Boolean(entry.panel);
    heading.textContent = entry.title;
    if (entry.panel) return;
    summary.textContent = entry.summary || entry.course;
    summary.hidden = Boolean(entry.model);
    reading.href = entry.href;
    mountVisiblePreview();
  }

  function select(position) {
    index = position;
    show();
    status.textContent = `已換成${heading.textContent}`;
    onChange(entries[index].href);
  }

  updateVisibility();
  show();
  toggle.addEventListener("click", () => {
    expanded = !expanded;
    updateVisibility();
    mountVisiblePreview();
  });
  compact.addEventListener("change", () => {
    updateVisibility();
    mountVisiblePreview();
  });
  next.hidden = entries.length < 2;
  next.addEventListener("click", () => select((index + 1) % entries.length));
  const scrollToLattice = () => requestAnimationFrame(() => lattice.scrollIntoView({ block: "nearest" }));
  if (opensLattice) scrollToLattice();
  window.addEventListener("hashchange", () => {
    if (location.hash !== "#lattice-demo") return;
    expanded = true;
    updateVisibility();
    if (index !== latticeIndex) select(latticeIndex);
    scrollToLattice();
  });
  return () => entries[index].href;
}
