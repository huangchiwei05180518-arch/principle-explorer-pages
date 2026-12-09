export const progressKey = "principle-lab-completed-v1";
const recentKey = "principle-lab-recommended-v1";
const recentWindow = 7 * 86_400_000;
const recentLimit = 5;
const normalize = href => href.split("#")[0].replace(/index\.html$/, "").replace(/\.html$/, "").replace(/\/$/, "") || "/";
let catalogue;

function stored(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function recent(now) {
  return stored(recentKey).filter(entry =>
    typeof entry?.href === "string" && Number.isFinite(entry.time) && now - entry.time < recentWindow
  ).slice(-recentLimit);
}

export function recentLabRoutes() {
  return recent(Date.now()).map(entry => entry.href);
}

export function readProgress() {
  return globalThis.window?.readingSync?.readProgress() ?? stored(progressKey).filter(href => typeof href === "string");
}

export async function recommendLab(seen, { unit, exclude = [] } = {}) {
  const order = new Map([...seen].map((href, index) => [normalize(href), index]));
  if (!order.size) return null;
  try {
    catalogue ??= fetch("/principle-explorer-pages/courses/progress-labs.json").then(response => {
      if (!response.ok) throw new Error("Lab catalogue unavailable");
      return response.json();
    });
    const completed = (await catalogue)
      .filter(entry => (!unit || entry.href === unit) && entry.articles.every(href => order.has(normalize(href))))
      .map(entry => ({
        entry, lastRead: Math.max(...entry.articles.map(href => order.get(normalize(href)))),
      }))
      .sort((left, right) => right.lastRead - left.lastRead);
    const skipped = new Set([...exclude, ...recentLabRoutes()]);
    for (const { entry } of completed) {
      const lab = entry.labs.find(([href]) => !skipped.has(href));
      if (lab) return { lab, unitTitle: entry.title };
    }
  } catch {
    catalogue = undefined;
  }
  return null;
}

function rememberLab(href) {
  const time = Date.now();
  const entries = recent(time).filter(entry => entry.href !== href);
  try { localStorage.setItem(recentKey, JSON.stringify([...entries, { href, time }].slice(-recentLimit))); }
  catch { /* Reading progress remains usable when storage is unavailable. */ }
}

export function rememberWhenVisible(node, href) {
  if (!("IntersectionObserver" in window)) {
    rememberLab(href);
    return () => {};
  }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting) && !node.hidden) {
      rememberLab(href);
      observer.disconnect();
    }
  });
  observer.observe(node);
  return () => observer.disconnect();
}
