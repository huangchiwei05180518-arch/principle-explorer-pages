const endpoint = "/principle-explorer-pages/api/reading-progress";
const progressKey = "principle-lab-completed-v1";
const recentKey = "principle-lab-recent-reading-v1";
const normalize = href => href.replace(/index\.html$/, "").replace(/\.html$/, "").replace(/\/$/, "");
const storageItem = key => key === recentKey ? "recent"
  : key.startsWith(recentKey + "-") ? "course:" + key.slice(recentKey.length + 1) : null;
const storageKey = item => item === "recent" ? recentKey : recentKey + "-" + item.slice(7);

function stored(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
  catch { return fallback; }
}

function deviceHistory() {
  const list = stored(progressKey, []);
  const completed = Array.isArray(list) ? list.filter(item => typeof item === "string").map(normalize) : [];
  const positions = {};
  try {
    for (const key of Object.keys(localStorage)) {
      const item = storageItem(key);
      const saved = item && stored(key, null);
      if (saved?.path?.startsWith?.("/") && saved.path.includes("#")) positions[item] = saved;
    }
  } catch {}
  return { completed, positions };
}

function project(history, changes) {
  const completed = new Set(history.completed);
  const positions = { ...history.positions };
  for (const change of changes) {
    if (change.type === "read") {
      completed.delete(change.path);
      if (change.read) completed.add(change.path);
    } else if (change.type === "position") {
      if (change.position) {
        positions.recent = change.position;
        if (change.course) positions["course:" + change.course] = change.position;
      } else delete positions.recent;
    }
  }
  return { completed: [...completed], positions };
}

function mergeIntoDevice(changes) {
  const history = project(deviceHistory(), changes);
  try {
    if (changes.some(change => change.type === "read")) localStorage.setItem(progressKey, JSON.stringify(history.completed));
    if (changes.some(change => change.type === "position") && !history.positions.recent) localStorage.removeItem(recentKey);
    for (const [item, position] of Object.entries(history.positions)) localStorage.setItem(storageKey(item), JSON.stringify(position));
  } catch {}
}

let snapshot, shown, request, retryTimer, findNextLesson, retryable = false;
let checking = true, online = false, importing = false;
let pending = [], early = [];
let clock = 0;
const queueKey = account => "principle-lab-sync-pending-v1-" + account;
const importKey = account => "principle-lab-sync-imported-v1-" + account;

function announce() {
  const next = snapshot ? project(snapshot, pending) : checking && early.length ? project(deviceHistory(), early) : undefined;
  const before = shown;
  shown = next;
  if (Boolean(before) !== Boolean(next) || JSON.stringify(before?.completed) !== JSON.stringify(next?.completed)) {
    window.dispatchEvent(new StorageEvent("storage", { key: progressKey }));
  }
  const fallback = !before || !next ? deviceHistory().positions : {};
  const previousPositions = before?.positions ?? fallback;
  const nextPositions = next?.positions ?? fallback;
  const items = new Set([...Object.keys(previousPositions), ...Object.keys(nextPositions)]);
  for (const item of items) {
    if (JSON.stringify(previousPositions[item]) !== JSON.stringify(nextPositions[item])) {
      window.dispatchEvent(new StorageEvent("storage", { key: storageKey(item) }));
    }
  }
  window.dispatchEvent(new Event("reading-sync-state"));
}

function saveQueue() {
  try {
    const key = queueKey(snapshot.account);
    if (pending.length) localStorage.setItem(key, JSON.stringify(pending));
    else localStorage.removeItem(key);
  } catch {}
}

function combine(left, right) {
  const changes = new Map();
  for (const change of [...left, ...right]) {
    const item = change.type === "read" ? change.path : change.type === "position"
      ? "position:" + (change.course ?? "") : "import";
    const before = changes.get(item);
    if (!before || (before.time ?? 0) <= (change.time ?? 0)) changes.set(item, change);
  }
  return [...changes.values()].sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
}

function push(change) {
  if (!snapshot && !checking) return false;
  const time = Math.max(Date.now(), clock + 1);
  clock = time;
  const event = { ...change, time, id: crypto.randomUUID() };
  if (!snapshot) early = combine(early, [event]);
  else {
    pending = combine(stored(queueKey(snapshot.account), []), combine(pending, [event]));
    saveQueue();
    void synchronize();
  }
  announce();
  return true;
}

function disconnect() {
  if (early.length) mergeIntoDevice(early);
  early = [];
  snapshot = undefined;
  pending = [];
  importing = false;
  checking = false;
}

function acknowledge(sent) {
  const ids = new Set(sent.map(change => change.id));
  pending = combine(stored(queueKey(snapshot.account), []), pending).filter(change => !ids.has(change.id));
  if (sent.some(change => change.type === "import")) {
    try { localStorage.setItem(importKey(snapshot.account), "true"); } catch {}
    importing = false;
  }
  saveQueue();
}

function synchronize() {
  if (request) return request;
  request = (async () => {
    retryable = false;
    const sent = snapshot ? pending.slice(0, 12) : [];
    const account = snapshot?.account;
    try {
      const response = await fetch(endpoint, {
        cache: "no-store", signal: AbortSignal.timeout(6000),
        ...(sent.length && {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ account, changes: sent }),
          keepalive: !sent.some(change => change.type === "import"),
        }),
      });
      if (response.status === 401 || response.status === 409) {
        disconnect();
        online = true;
        retryable = response.status === 409;
        return;
      }
      if (!response.ok) throw new Error("Reading sync unavailable");
      const value = await response.json();
      if (typeof value.account !== "string" || !Array.isArray(value.completed) || !value.positions) throw new Error();
      snapshot = value;
      if (account !== value.account) {
        pending = combine(stored(queueKey(value.account), []), early);
        saveQueue();
      } else if (sent.length) acknowledge(sent);
      early = [];
      checking = false;
      online = true;
    } catch {
      if (!snapshot) disconnect();
      online = false;
      retryable = true;
    } finally {
      request = undefined;
      announce();
      if (retryable || pending.length) {
        clearTimeout(retryTimer);
        retryTimer = setTimeout(synchronize, retryable ? 15000 : 0);
      }
    }
  })();
  return request;
}

export const readingSync = {
  readProgress: () => shown?.completed,
  readPosition: key => shown && storageItem(key) ? shown.positions[storageItem(key)] ?? null : undefined,
  setRead: (path, read) => push({ type: "read", path: normalize(path), read }),
  setPosition: (position, course) => push({ type: "position", position, course }),
  setNextLesson: find => { findNextLesson = find; },
  nextUnread: path => snapshot && findNextLesson?.(path, new Set(shown.completed)),
};

function setupControls() {
  const root = document.querySelector("[data-reading-sync]");
  if (!root) return;
  const login = root.querySelector("[data-sync-login]");
  const logout = root.querySelector("[data-sync-logout]");
  const label = root.querySelector("[data-sync-label]");
  const bring = root.querySelector("[data-sync-import]");
  const returnTo = encodeURIComponent("/principle-explorer-pages/courses/#reading-resume");
  login.href = "/signin-with-chatgpt?return_to=" + returnTo;
  logout.href = "/signout-with-chatgpt?return_to=" + returnTo;
  const render = () => {
    const device = deviceHistory();
    const hasHistory = device.completed.length || Object.keys(device.positions).length;
    const imported = snapshot && stored(importKey(snapshot.account), false);
    login.hidden = Boolean(snapshot);
    logout.hidden = !snapshot;
    bring.hidden = !snapshot || !hasHistory || imported;
    bring.disabled = importing || pending.some(change => change.type === "import");
    label.textContent = !snapshot ? "登入後可在手機和電腦接著讀。" :
      !online ? "暫時離線，重新連線後會同步。" :
      bring.disabled ? "正在匯入此裝置的閱讀紀錄。" :
      pending.length ? "正在同步閱讀進度。" :
      imported ? "此裝置的閱讀紀錄已匯入，已同步。" : "已同步閱讀進度。";
  };
  bring.addEventListener("click", () => {
    if (!snapshot || importing) return;
    const device = deviceHistory();
    const positions = Object.entries(device.positions).slice(0, 24).map(([item, position]) => ({ item, position }));
    importing = true;
    push({ type: "import", completed: [...new Set(device.completed)].slice(0, 512), positions });
  });
  window.addEventListener("reading-sync-state", render);
  render();
  const reveal = () => { if (location.hash === "#reading-resume") root.closest("details").open = true; };
  window.addEventListener("hashchange", reveal);
  reveal();
}

window.readingSync = readingSync;
setupControls();
window.addEventListener("online", synchronize);
window.addEventListener("pageshow", event => { if (event.persisted) void synchronize(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) void synchronize(); });
setInterval(() => { if (snapshot && !document.hidden) void synchronize(); }, 30000);
void synchronize();
