import { prepareClip } from './clip.mjs';

for (const figure of document.querySelectorAll('figure[data-math-steps]')) {
  const frames = [...figure.querySelectorAll('[data-math-frame]')];
  const button = figure.querySelector('[data-math-next]');
  const result = figure.querySelector('[data-math-result]');
  const title = figure.querySelector('svg > title');
  let current = 0;

  function show() {
    frames.forEach((frame, index) => frame.toggleAttribute('hidden', index !== current));
    const frame = frames[current];
    result.textContent = frame.dataset.summary;
    title.textContent = frame.dataset.description;
    button.textContent = frames[(current + 1) % frames.length].dataset.action;
  }

  button.addEventListener('click', () => {
    current = (current + 1) % frames.length;
    show();
  });
  show();
  figure.querySelector('[data-math-controls]').hidden = false;
}

const clips = document.querySelectorAll('video[data-math-animation]');
if ('IntersectionObserver' in window && clips.length) {
  const nearby = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      nearby.unobserve(target);
      prepareClip(target);
    }
  }, { rootMargin: '240px 0px' });
  for (const clip of clips) {
    clip.controls = false;
    nearby.observe(clip);
  }
}
