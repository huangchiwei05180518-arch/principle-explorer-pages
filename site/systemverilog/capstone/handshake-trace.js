document.querySelectorAll('[data-trace-form]').forEach((form) => {
  const groups = [...form.querySelectorAll('[data-trace-group]')];
  const status = form.querySelector('[data-trace-status]');
  const actions = form.querySelector('[data-trace-actions]');

  function clearFeedback(group) {
    group.querySelector('[data-trace-note]').textContent = '';
    group.querySelectorAll('[aria-invalid]').forEach((field) => {
      field.removeAttribute('aria-invalid');
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    let incomplete = 0;
    let incorrect = 0;

    for (const group of groups) {
      clearFeedback(group);
      const fields = [...group.querySelectorAll('select[data-answer]')];
      const note = group.querySelector('[data-trace-note]');
      const blank = fields.filter((field) => field.value === '');
      const wrong = fields.filter((field) => field.value && field.value !== field.dataset.answer);

      for (const field of [...blank, ...wrong]) field.setAttribute('aria-invalid', 'true');

      if (blank.length) {
        incomplete++;
        note.textContent = '這組還有欄位未選。';
      } else if (wrong.length) {
        incorrect++;
        note.textContent = group.dataset.hint;
      } else {
        note.textContent = '這組正確。';
      }
    }

    const result = [];
    if (incomplete) result.push(`有 ${incomplete} 組尚未填完`);
    if (incorrect) result.push(`有 ${incorrect} 組需要重查`);
    status.textContent = result.length ? `${result.join('，')}。請看各組下方提示。` : form.dataset.success;
  });

  form.addEventListener('change', (event) => {
    const group = event.target.closest('[data-trace-group]');
    if (group) clearFeedback(group);
    status.textContent = '';
  });

  form.addEventListener('reset', () => {
    groups.forEach(clearFeedback);
    status.textContent = '已清除本題作答。';
  });

  actions.hidden = false;
});
