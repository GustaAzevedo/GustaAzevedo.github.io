/* Counts visits, sections seen and clicks. It sends only names that already exist on the page: never what a person types,
 * no cookie and no visitor number. A person can turn it off on /privacy/, and browsers that ask not to be tracked are not counted. */
globalThis.stats = (() => {
  const { to, host } = document.currentScript.dataset;
  const page = location.pathname.replace(/index\.html$/, '');
  const read = () => { try { return localStorage.getItem('stats'); } catch { return null; } };
  const refused = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  const on = () => location.hostname === host && !navigator.webdriver && !refused() && read() !== 'off';
  const slug = (value) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const once = new Set();

  function send(path, event) {
    if (!on() || once.has(path)) return;
    once.add(path);
    const data = new URLSearchParams({ p: path, t: event ? '' : document.title, s: `${innerWidth},${innerHeight},${devicePixelRatio}`, rnd: Math.random().toString(36).slice(2) });
    if (event) data.set('e', 'true');
    else {
      // Only the site a person came from, never the full address. ?ref= names a link that I shared myself.
      const mine = slug(new URLSearchParams(location.search).get('ref') ?? '');
      let from = '';
      try { from = new URL(document.referrer).origin; } catch { /* opened directly */ }
      if (mine) data.set('r', mine); else if (from && from !== location.origin) data.set('r', from);
    }
    navigator.sendBeacon?.(`${to}?${data}`);
  }

  const PARTS = '[data-seen], main > section:not(:has([data-seen])), main > div:not(:has([data-seen])), .foot, .top';
  const partOf = (el) => { const part = el.closest(PARTS) ?? el.closest('main > *'); return part ? slug(part.dataset.seen || part.id || part.classList[0] || 'page') : 'page'; };
  const sections = () => [...document.querySelectorAll(PARTS.replace(', .top', ''))];
  /** The same name in both languages, so a click in Portuguese and one in English add up. */
  function nameOf(el) {
    let what = el.dataset.where || el.id;
    if (!what && el.matches('a[href]')) {
      const { host: site, pathname, hash } = new URL(el.href);
      what = slug(site === location.host ? hash || pathname : site.replace(/^www\./, '') + pathname) || 'home';
    }
    what ||= el.querySelector('[lang="en"]:not(.sr *)')?.textContent;
    if (!what || el.classList.contains('swap')) {
      // No text in both languages: the kind of button and its place in the list, such as swap-1.
      const kind = el.classList[0] ? `.${el.classList[0]}` : `${el.parentElement.id ? `#${el.parentElement.id} > ` : ''}${el.localName}`;
      what = `${kind}-${[...document.querySelectorAll(kind)].indexOf(el) + 1}`;
    }
    return `${partOf(el)}/${slug(what)}`;
  }
  const CLICK = 'a[href], button, summary, input[type="range"]';
  const count = (action, detail = '') => send(`do|${page}|${slug(action)}${detail ? `/${slug(detail)}` : ''}`, true);

  send(page);
  addEventListener('click', (event) => { const el = event.target.closest?.(CLICK); if (el) send(`click|${page}|${nameOf(el)}`, true); }, true);

  // A section counts as seen after one second with half of it, or half of the screen, showing.
  const timers = new Map();
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, intersectionRatio, intersectionRect } of entries) {
      const enough = isIntersecting && (intersectionRatio >= .5 || intersectionRect.height >= innerHeight / 2);
      if (!enough) { clearTimeout(timers.get(target)); timers.delete(target); }
      else if (!timers.has(target)) timers.set(target, setTimeout(() => { send(`seen|${page}|${partOf(target)}`, true); seen.unobserve(target); }, 1000));
    }
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  sections().forEach((one) => seen.observe(one));

  // Notes: how much of the text was reached.
  const text = document.querySelector('.article');
  if (text) addEventListener('scroll', () => {
    const { top, height } = text.getBoundingClientRect();
    for (const part of [25, 50, 75, 100]) if (innerHeight - top >= height * part / 100) send(`read|${page}|${part}`, true);
  }, { passive: true });

  const choice = document.getElementById('stats-choice');
  if (choice) {
    const draw = () => {
      const off = read() === 'off';
      choice.disabled = refused();
      for (const [key, show] of [['on', !off && !refused()], ['off', off && !refused()], ['asked', refused()]]) document.querySelectorAll(`[data-stats="${key}"]`).forEach((el) => { el.hidden = !show; });
    };
    choice.hidden = false;
    choice.addEventListener('click', () => {
      try { if (read() === 'off') localStorage.removeItem('stats'); else localStorage.setItem('stats', 'off'); } catch { /* private mode */ }
      draw();
    });
    draw();
  }
  return { count, nameOf, partOf, sections, CLICK };
})();
