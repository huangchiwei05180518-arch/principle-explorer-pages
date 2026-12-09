(() => {
  const form = document.querySelector(".updates-filters");
  const course = form.elements.course;
  const kind = form.elements.type;
  const count = document.querySelector(".updates-count");
  const rss = document.querySelector(".updates-rss");
  const entries = [...document.querySelectorAll(".updates-archive > li")];

  function filter() {
    let visible = 0;
    for (const entry of entries) {
      const matches = (!course.value || entry.dataset.course === course.value)
        && (!kind.value || entry.dataset.kind === kind.value);
      entry.hidden = !matches;
      if (matches) visible++;
    }
    count.textContent = visible ? `顯示 ${visible} 則上架紀錄` : "這個課程沒有符合類型的紀錄。";
    rss.href = course.value ? course.value + ".xml" : "rss.xml";
    rss.textContent = course.value ? "訂閱這門課的 RSS" : "訂閱全部課程 RSS";

    const url = new URL(location.href);
    for (const field of [course, kind]) {
      if (field.value) url.searchParams.set(field.name, field.value);
      else url.searchParams.delete(field.name);
    }
    history.replaceState(history.state, "", url);
  }

  const query = new URLSearchParams(location.search);
  for (const field of [course, kind]) {
    const value = query.get(field.name);
    if ([...field.options].some(option => option.value === value)) field.value = value;
  }
  form.addEventListener("change", filter);
  form.hidden = false;
  filter();
})();
