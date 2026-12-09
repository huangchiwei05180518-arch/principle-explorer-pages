import { plotFigure } from './plots.mjs';
import { prepareClip } from '../clip.mjs';

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function button(text) {
  const element = node('button', text);
  element.type = 'button';
  return element;
}

function tableFor({ caption, headings, rows }) {
  const scroll = node('div', undefined, 'lab-table');
  scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', caption);
  const table = node('table');
  const header = table.createTHead().insertRow();
  for (const heading of headings) {
    const cell = node('th', heading);
    cell.scope = 'col';
    header.append(cell);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    if (String(row.at(-1)).includes("本列")) tr.dataset.selected = "";
    row.forEach((value, index) => {
      const cell = node(index ? 'td' : 'th', value);
      if (!index) cell.scope = 'row';
      tr.append(cell);
    });
  }
  table.createCaption().textContent = caption;
  scroll.append(table);
  return scroll;
}

function controlFor(spec, read, update) {
  const id = 'setting-' + spec.id;
  const holder = node(spec.type === 'bits' ? 'fieldset' : 'div', undefined, 'lab-control');
  holder.dataset.kind = spec.type;
  const help = spec.help ? node('small', spec.help) : null;
  if (help) help.id = id + '-help';
  if (spec.type === 'bits') {
    holder.append(node('legend', spec.label));
    const group = node('div', undefined, 'lab-bits');
    const toggles = spec.items.map((label, index) => {
      const toggle = button(label);
      toggle.addEventListener('click', () => update(spec.id, read() ^ (1 << index)));
      group.append(toggle);
      return toggle;
    });
    holder.append(group);
    if (help) {
      holder.setAttribute('aria-describedby', help.id);
      holder.append(help);
    }
    return { holder, sync() {
      toggles.forEach((element, index) => element.setAttribute('aria-pressed', String(Boolean(read() & (1 << index)))));
    } };
  }
  const label = node('label', spec.label);
  label.htmlFor = id;
  holder.append(label);
  const input = node(spec.type === 'select' ? 'select' : 'input');
  input.id = id;
  if (help) input.setAttribute('aria-describedby', help.id);
  let sync;
  if (spec.type === 'select') {
    spec.options.forEach(([, label], index) => {
      const choice = node('option', label);
      choice.value = String(index);
      input.append(choice);
    });
    input.addEventListener('change', () => update(spec.id, spec.options[input.selectedIndex][0]));
    sync = () => { input.selectedIndex = spec.options.findIndex(([value]) => value === read()); };
  } else {
    const output = node('output');
    output.setAttribute('for', id);
    output.setAttribute('aria-hidden', 'true');
    holder.append(output);
    input.type = 'range';
    input.min = spec.min;
    input.max = spec.max;
    input.step = spec.step;
    input.addEventListener('input', () => update(spec.id, input.valueAsNumber, false));
    input.addEventListener('change', () => update(spec.id, input.valueAsNumber));
    sync = () => { input.value = output.value = String(read()); };
  }
  holder.append(input);
  if (help) holder.append(help);
  return { holder, sync };
}

const firstControl = {
  'linear-congruence-solutions': 'b',
  'least-squares-projection': 't',
  'outliers-and-robust-summaries': 'value',
  'wilson-interval-coverage': 'n',
  'huffman-weight-experiment': 'A',
  'binary-channel-input-experiment': 'sent',
};

function presetOrder(slug, presets) {
  return slug === 'matrix-grid-rank' ? [0, 2, 3, 1].map(index => presets[index]) : presets;
}

function hammingBoard(flip) {
  const board = node('div', undefined, 'lab-hamming');
  function row(label, interactive) {
    const group = node('div', undefined, 'lab-bit-row');
    const positions = node('div', undefined, 'lab-bit-positions');
    const tiles = Array.from({length: 7}, (_, index) => {
      const tile = interactive ? button() : node('span');
      tile.className = 'lab-bit-tile';
      const position = node('small', index + 1);
      position.setAttribute('aria-hidden', 'true');
      const value = node('strong');
      tile.append(position, value);
      if (interactive) tile.addEventListener('click', () => flip(index));
      positions.append(tile);
      return {tile, value};
    });
    group.append(node('span', label), positions);
    board.append(group);
    return tiles;
  }
  const sent = row('原碼字', false);
  const received = row('收到的位元（可翻轉）', true);
  const decoded = row('解碼後', false);
  const syndrome = node('p', undefined, 'lab-syndrome');
  board.append(syndrome);
  return {board, draw(data) {
    for (let i = 0; i < 7; i++) {
      sent[i].value.textContent = data.sent[i];
      received[i].value.textContent = data.received[i];
      decoded[i].value.textContent = data.decoded[i];
      const flipped = Boolean(data.changed & (1 << i));
      received[i].tile.setAttribute('aria-pressed', String(flipped));
      received[i].tile.setAttribute('aria-label', `第 ${i + 1} 位，目前 ${data.received[i]}，按一下翻轉`);
      decoded[i].tile.classList.toggle('lab-bit-corrected', data.correction === i + 1);
    }
    syndrome.textContent = `症候 ${data.syndrome}　｜　${data.correction ? `解碼器翻第 ${data.correction} 位` : '解碼器保留收到的位元'}`;
  }};
}

function mount(root, lab) {
  const part = name => root.querySelector(`[data-lab-${name}]`);
  const defaults = Object.fromEntries(lab.controls.map(spec => [spec.id, spec.default]));
  const primaryId = firstControl[lab.slug];
  const presetMenu = part('preset-menu');
  const values = {...defaults};
  const hamming = lab.slug === 'hamming-miscorrection';
  let plotObserver;
  let gridChart;
  let previous;
  let committed;
  let nextPreset;

  function update(id, value, commit = true) {
    values[id] = value;
    refresh(commit);
  }

  const handles = lab.controls.filter(spec => !(hamming && spec.id === 'flips')).map(spec => {
    const handle = controlFor(spec, () => values[spec.id], update);
    const holder = part(spec.id === primaryId ? 'primary' : 'settings');
    holder.append(handle.holder);
    holder.hidden = false;
    return handle;
  });
  const presets = lab.presets.map(preset => {
    const element = presetMenu ? node('option', preset.label) : button(preset.label);
    const state = {...defaults, ...preset.values};
    const apply = () => {
      Object.assign(values, state);
      refresh(true);
    };
    if (!presetMenu) element.addEventListener('click', apply);
    return {element, state, apply};
  });
  (presetMenu ?? part('presets')).append(...presets.map(preset => preset.element));
  presetMenu?.addEventListener('change', () => presets[presetMenu.selectedIndex - 1]?.apply());
  let next;
  if (!presetMenu && !hamming && !primaryId) {
    next = button();
    next.className = 'lab-next-case';
    next.addEventListener('click', () => nextPreset.apply());
    part('primary').append(next);
    part('primary').hidden = false;
  }
  const sequence = presetOrder(lab.slug, presets);
  const bitBoard = hamming ? hammingBoard(index => update('flips', values.flips ^ (1 << index))) : null;
  if (bitBoard) part('visual').append(bitBoard.board);

  function drawVisual(scenario, animate) {
    plotObserver?.disconnect();
    const visual = part('visual');
    const output = part('output');
    const tables = scenario.tables ?? [];
    const [firstPlot, ...otherPlots] = (scenario.plots ?? []).map((plot, index) => {
      if (index || plot.kind !== 'linear-grid') return plotFigure(plot);
      if (gridChart) gridChart.update(plot, animate);
      else gridChart = plotFigure(plot, { scene: Boolean(presetMenu) });
      return gridChart;
    });
    const showTable = !bitBoard && !firstPlot && Boolean(tables.length);
    if (bitBoard && scenario.hamming) bitBoard.draw(scenario.hamming);
    if (!bitBoard && (!firstPlot || firstPlot.figure !== visual.firstElementChild)) {
      visual.replaceChildren();
      if (firstPlot) visual.append(firstPlot.figure);
      else if (showTable) visual.append(tableFor(tables[0]));
      else if (scenario.context) visual.append(node('p', scenario.context, 'lab-context'));
    }
    output.replaceChildren();
    if (scenario.facts?.length) {
      const facts = node('dl', undefined, 'lab-facts');
      for (const [label, value] of scenario.facts) {
        const card = node('div');
        card.append(node('dt', label), node('dd', value));
        facts.append(card);
      }
      output.append(facts);
    }
    output.append(...otherPlots.map(plot => plot.figure), ...tables.slice(showTable ? 1 : 0).map(tableFor));
    const charts = [firstPlot, ...otherPlots].filter(Boolean);
    if (charts.length && 'ResizeObserver' in window) {
      const byCanvas = new Map(charts.map(chart => [chart.canvas, chart]));
      plotObserver = new ResizeObserver(entries => entries.forEach(entry => byCanvas.get(entry.target)?.draw()));
      charts.forEach(chart => plotObserver.observe(chart.canvas));
    }
    charts.forEach(chart => chart.draw());
  }

  function refresh(commit) {
    handles.forEach(handle => handle.sync());
    let active;
    for (const preset of presets) {
      const matches = Object.entries(preset.state).every(([id, value]) => values[id] === value);
      if (matches && !active) active = preset;
      if (!presetMenu) preset.element.setAttribute('aria-pressed', String(matches));
    }
    if (presetMenu) presetMenu.selectedIndex = presets.indexOf(active) + 1;
    if (next) {
      const current = sequence.indexOf(active);
      nextPreset = sequence[(current + 1) % sequence.length];
      next.textContent = nextPreset.element.textContent;
    }
    const scenario = lab.evaluate(values);
    const snapshot = {key: JSON.stringify(values), outcome: scenario.outcome, setup: scenario.setup};
    if (commit && committed?.key !== snapshot.key) {
      previous = committed;
      committed = snapshot;
    }
    const reference = committed?.key === snapshot.key ? previous : committed;
    part('comparison').hidden = !reference;
    part('previous').textContent = reference ? [reference.setup, reference.outcome].filter(Boolean).join('。') : '';
    part('outcome').textContent = presetMenu ? scenario.previewOutcome : scenario.outcome;
    part('reason').textContent = scenario.explanation;
    drawVisual(scenario, commit);
  }

  part('reset').addEventListener('click', () => {
    Object.assign(values, defaults);
    previous = committed = undefined;
    refresh(true);
  });
  part('workspace').hidden = false;
  part('loading').hidden = true;
  refresh(true);
}


export function mountLabPreview(target, lab) {
  const visual = node('div', undefined, 'home-lab-preview-visual');
  const action = node('div', undefined, 'home-lab-preview-action');
  const result = node('p', undefined, 'home-demo-observation');
  result.setAttribute('role', 'status');
  const defaults = Object.fromEntries(lab.controls.map(spec => [spec.id, spec.default]));
  const primary = lab.controls.find(spec => spec.id === firstControl[lab.slug]);
  let values = {...defaults};
  let observer;
  let chart;
  let step = -1;

  function draw() {
    observer?.disconnect();
    const scenario = lab.evaluate(values);
    const plot = scenario.plots?.[0];
    const table = scenario.tables?.[0];
    visual.hidden = false;
    if (plot) {
      if (chart?.update && plot.kind === 'linear-grid') chart.update(plot);
      else {
        chart?.dispose();
        chart = plotFigure(plot);
        visual.replaceChildren(chart.figure);
      }
      chart.draw();
      if ('ResizeObserver' in window) {
        observer = new ResizeObserver(chart.draw);
        observer.observe(chart.canvas);
      }
    } else if (table) {
      visual.replaceChildren(tableFor(table));
    } else {
      visual.textContent = scenario.context ?? '';
      visual.hidden = !visual.textContent;
    }
    result.textContent = scenario.previewOutcome ?? scenario.outcome;
  }

  if (primary) {
    const handle = controlFor(primary, () => values[primary.id], (id, value) => {
      values[id] = value;
      handle.sync();
      draw();
    });
    action.append(handle.holder);
    handle.sync();
  } else if (lab.presets.length > 1) {
    const presets = presetOrder(lab.slug, lab.presets)
      .map(preset => ({label: preset.label, values: {...defaults, ...preset.values}}));
    step = presets.findIndex(preset => lab.controls.every(spec => preset.values[spec.id] === defaults[spec.id]));
    const next = button(presets[(step + 1) % presets.length].label);
    action.classList.add('home-demo-controls');
    next.addEventListener('click', () => {
      step = (step + 1) % presets.length;
      values = presets[step].values;
      next.textContent = presets[(step + 1) % presets.length].label;
      draw();
    });
    action.append(next);
  }
  target.append(visual, action, result);
  draw();
  return () => {
    observer?.disconnect();
    chart?.dispose();
  };
}


function setupLabViews(root) {
  const tablist = root.querySelector('[data-lab-views]');
  if (!tablist) return;
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const video = root.querySelector('.lab-manim-video');
  let prepared = false;
  video.controls = false;

  function select(index) {
    tabs.forEach((tab, position) => {
      const active = position === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[position].hidden = !active;
    });
    if (!panels[index].contains(video)) video.pause();
    else if (!prepared) {
      prepared = true;
      prepareClip(video);
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('keydown', event => {
      let next;
      switch (event.key) {
        case 'ArrowRight': next = (index + 1) % tabs.length; break;
        case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      select(next);
      tabs[next].focus();
    });
  });
  tablist.hidden = false;
}

const root = document.querySelector('main[data-math-lab]');
if (root) {
  setupLabViews(root);
  try {
    const { labs } = await import(`./modules/${root.dataset.mathLabCourse}.mjs`);
    const lab = labs.find(entry => entry.slug === root.dataset.mathLab);
    if (!lab) throw new Error('Unknown lab');
    mount(root, lab);
  } catch (error) {
    root.querySelector('[data-lab-loading]').textContent = '實驗載入失敗。請重新整理，或先從下方課文連結閱讀做法。';
    console.error(error);
  }
}
