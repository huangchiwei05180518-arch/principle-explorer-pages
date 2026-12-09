import { setupHomeFeature } from "./home-feature.mjs";
import { progressKey, readProgress, recentLabRoutes, recommendLab, rememberWhenVisible } from "./progress-labs.mjs";

const root = document.querySelector(".home-lab");
const labs = JSON.parse(root.querySelector("[data-home-lab-options]").textContent);
const heading = root.querySelector("#home-lab-title");
const link = root.querySelector("[data-home-lab-link]");
const title = root.querySelector("[data-home-lab-title]");
const course = root.querySelector("[data-home-lab-course]");
const summary = root.querySelector("#home-lab-summary");
const next = root.querySelector("[data-home-lab-next]");
const announcement = root.querySelector("[data-home-lab-announcement]");
const today = new Date();
const localDay = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86_400_000;
let index = localDay % labs.length;
let progressHref;
let stopWatching;
let request = 0;

function render([href, label, courseName, description], unitTitle = "") {
  stopWatching?.();
  progressHref = unitTitle ? href : undefined;
  heading.textContent = unitTitle ? "接著做 Lab" : "今日 Lab";
  root.dataset.labSource = unitTitle ? "reading" : "daily";
  link.href = href;
  title.textContent = label;
  course.textContent = unitTitle ? "已讀完〈" + unitTitle + "〉" : courseName;
  summary.textContent = description;
  next.hidden = labs.length < 2 && !progressHref;
  if (unitTitle) stopWatching = rememberWhenVisible(link, href);
}

function showDaily(featuredRoute) {
  if (!labs.length) return;
  const recent = new Set(recentLabRoutes());
  const ordered = [...labs.slice(index), ...labs.slice(0, index)];
  const available = ordered.filter(([href]) => href !== featuredRoute);
  const lab = available.find(([href]) => !recent.has(href)) || available[0] || ordered[0];
  index = labs.indexOf(lab);
  render(lab);
}

async function showProgress(featuredRoute, exclude = [], announce = false) {
  const ticket = ++request;
  const choice = await recommendLab(readProgress(), { exclude: [featuredRoute, ...exclude] });
  if (ticket !== request) return;
  if (choice) render(choice.lab, choice.unitTitle);
  if (announce) announcement.textContent = "已換成" + title.textContent;
}

const activeFeature = setupHomeFeature(localDay, href => {
  request++;
  if (progressHref && progressHref !== href) return;
  showDaily(href);
  void showProgress(href);
});
function refreshProgress() {
  const featured = activeFeature();
  showDaily(featured);
  void showProgress(featured);
}
refreshProgress();

next.addEventListener("click", () => {
  const previous = link.pathname;
  const featured = activeFeature();
  request++;
  index = (index + 1) % labs.length;
  showDaily(featured);
  if (readProgress().length) void showProgress(featured, [previous], true);
  else announcement.textContent = "已換成" + title.textContent;
});
window.addEventListener("storage", event => {
  if (event.key === progressKey || event.key === null) refreshProgress();
});
window.addEventListener("pageshow", event => {
  if (event.persisted) refreshProgress();
});
