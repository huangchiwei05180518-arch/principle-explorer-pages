(() => {
  const next = document.querySelector('a[data-reading-destination]');
  const followSavedSection = () => {
    let fragment = '';
    try {
      fragment = decodeURIComponent(location.hash.slice(1));
    } catch {
      // An invalid saved fragment opens the merged article on a legacy page.
    }
    const anchor = fragment ? document.getElementById(fragment) : null;
    const keep = next?.hasAttribute('data-keep-unmapped-fragments');
    const bookmark = anchor instanceof HTMLAnchorElement &&
      ((next && !keep) || anchor.hasAttribute('data-practice-destination')) ? anchor.href : null;
    const fallback = anchor && keep ? null : next?.href;
    const target = anchor?.getAttribute('data-moved-to') || bookmark || fallback;
    if (target) {
      const url = new URL(target, location.href);
      if (next?.hasAttribute('data-preserve-query')) url.search = location.search;
      location.replace(url.href);
    }
  };
  followSavedSection();
  if (!next || next.hasAttribute('data-keep-unmapped-fragments')) {
    window.addEventListener('hashchange', followSavedSection);
  }
})();
