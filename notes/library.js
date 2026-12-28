/* The library filters what is already on the page. The choices go to the address, so a filtered list can be shared. */
{
  const root = document.documentElement;
  const pt = () => root.lang === 'pt-BR';
  const library = document.getElementById('library');
  const words = document.getElementById('words');
  const found = document.getElementById('found');
  const rows = [...library.querySelectorAll('.row')];
  const months = [...library.querySelectorAll('.month')];
  const results = document.getElementById('results');
  const more = library.querySelector('.more');
  const GROUPS = ['theme', 'reader', 'tag', 'month', 'sort'];
  const flat = library.querySelector('.flat');
  const buttons = [...library.querySelectorAll('[data-group]')];
  const known = (group, id) => id && buttons.some((one) => one.dataset.group === group && one.dataset.id === id) ? id : '';
  const from = new URLSearchParams(location.search);
  const state = Object.fromEntries(GROUPS.map((group) => [group, known(group, from.get(group))]));
  words.value = (from.get('q') ?? '').slice(0, 80);
  const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  /* The full text of the notes comes once, on the first search. */
  let texts = null;
  const load = async () => {
    if (texts) return;
    texts = {};
    try { for (const note of await (await fetch('/notes/index.json')).json()) texts[note.url] = plain(`${note.words.en} ${note.words.pt}`); if (words.value) update(false); } catch { texts = null; }
  };
  words.addEventListener('focus', load);
  if (words.value) load();

  const about = (row) => plain(`${row.textContent} ${row.dataset.tags}`) + (texts?.[row.querySelector('a').getAttribute('href')] ?? '');
  const fits = (row) => (!state.theme || row.dataset.themeId === state.theme) && (!state.tag || row.dataset.tags.split(' ').includes(state.tag)) && (!state.month || (row.dataset.date ?? '').startsWith(state.month)) && (!state.reader || row.dataset.readers.split(' ').includes(state.reader))
    && plain(words.value).split(/\s+/).filter(Boolean).every((word) => about(row).includes(word));
  let telling;
  function apply() {
    const had = document.activeElement;
    let [written, coming] = [0, 0];
    for (const row of rows) { const ok = fits(row); row.hidden = !ok; if (ok) { if (row.dataset.date) written += 1; else coming += 1; } }
    const compare = { old: (a, b) => a.dataset.date.localeCompare(b.dataset.date), short: (a, b) => a.dataset.minutes - b.dataset.minutes }[state.sort] ?? ((a, b) => b.dataset.date.localeCompare(a.dataset.date));
    // By length, the months do not matter: the notes go to a single list.
    for (const row of rows.filter((one) => one.dataset.date).sort(compare)) (state.sort === 'short' ? flat : results.querySelector(`[data-month="${row.dataset.date.slice(0, 7)}"]`)).querySelector('ol').append(row);
    for (const month of months) { month.hidden = ![...month.querySelectorAll('.row')].some((row) => !row.hidden); }
    [...results.children].sort((a, b) => (state.sort === 'old' ? 1 : -1) * a.dataset.month.localeCompare(b.dataset.month)).forEach((month) => results.append(month));
    buttons.forEach((one) => one.setAttribute('aria-pressed', state[one.dataset.group] === one.dataset.id));
    const active = Boolean(words.value.trim() || state.theme || GROUPS.some((group) => state[group]));
    library.querySelector('.found .clear').hidden = !active;
    library.querySelector('.empty').hidden = written + coming > 0;
    const inside = ['reader', 'tag', 'month', 'sort'].filter((group) => state[group]).length;
    more.querySelector('.on').hidden = !inside;
    more.querySelector('.on').textContent = inside;
    const notes = pt() ? `${written} ${written === 1 ? 'nota' : 'notas'}` : `${written} ${written === 1 ? 'note' : 'notes'}`;
    const text = coming ? `${notes}${pt() ? `, e ${coming} a seguir` : `, and ${coming} coming next`}` : notes;
    // Read aloud only when the typing stops.
    clearTimeout(telling);
    telling = setTimeout(() => { if (found.textContent !== text) found.textContent = text; }, document.activeElement === words && words.value ? 600 : 0);
    if (had !== document.activeElement && had?.isConnected) had.focus({ preventScroll: true });
  }
  function update(move = true) {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    for (const group of GROUPS) if (state[group]) url.searchParams.set(group, state[group]); else url.searchParams.delete(group);
    if (words.value.trim()) url.searchParams.set('q', words.value.trim()); else url.searchParams.delete('q');
    history.replaceState(null, '', url);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === 'less';
    if (!move || calm || !document.startViewTransition) return apply();
    // While the list changes place, each row has a name of its own, so the browser moves it instead of blinking.
    rows.forEach((row, i) => { row.style.viewTransitionName = `row-${i}`; });
    document.startViewTransition(apply).finished.finally(() => rows.forEach((row) => { row.style.viewTransitionName = ''; }));
  }
  library.addEventListener('click', ({ target }) => {
    const button = target.closest('[data-group]');
    if (button) {
      const { group, id } = button.dataset;
      state[group] = state[group] === id ? '' : id;
      update();
    } else if (target.closest('.clear')) {
      GROUPS.forEach((group) => { state[group] = ''; });
      words.value = '';
      update();
      words.focus();
    }
  });
  let wait;
  words.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => update(false), 160); });
  library.querySelector('.filters').addEventListener('submit', (event) => event.preventDefault());
  // A subject that has not been written yet goes to the message in the language of the page.
  const name = () => library.querySelectorAll('[data-title-pt]').forEach((link) => { link.dataset.titleEn ??= new URL(link.href).searchParams.get('title'); const url = new URL(link.href); url.searchParams.set('title', pt() ? link.dataset.titlePt : link.dataset.titleEn); link.href = url; });
  new MutationObserver(() => { name(); apply(); }).observe(root, { attributeFilter: ['lang'] });
  name();
  apply();
  if (GROUPS.slice(1).some((group) => state[group])) more.open = true;
}
