{
  // Empty means off: nothing is loaded and nobody is asked anything.
  const METRICS = {
    umami: { src: '', id: '' }, // both come from the tracking code in Umami
    clarity: ''                 // project id in Microsoft Clarity
  };

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const pt = () => root.lang === 'pt-BR';
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } }
  };
  const track = (name, data) => window.umami?.track(name, data);

  /* Boxes */
  const boxes = [...document.querySelectorAll('button.box')]; // a span is only part of the scenery
  function nameBoxes() {
    for (const box of boxes) {
      const extra = 'extra' in box.dataset;
      const result = box.getAttribute('aria-pressed') !== 'true' ? ''
        : pt() ? (extra ? ', fora da lista' : ', na lista') : (extra ? ', not on the list' : ', on the list');
      box.setAttribute('aria-label', `${pt() ? 'Bipar caixa' : 'Scan box'} ${box.dataset.id}${result}`);
    }
  }
  for (const box of document.querySelectorAll('.box')) {
    const words = 'extra' in box.dataset ? ['Not on the list', 'Fora da lista'] : ['On the list', 'Na lista'];
    box.innerHTML = `<span class="chip"><span lang="en">${words[0]}</span><span lang="pt-BR">${words[1]}</span></span>
      <svg viewBox="0 0 220 180" aria-hidden="true"><use href="#carton"/><text x="110" y="151" text-anchor="middle" font-size="16" font-weight="500" fill="#1c1a16">${box.dataset.id}</text><path class="laser" d="M38 107h144v4H38z"/></svg>`;
    if (boxes.includes(box)) box.addEventListener('click', () => {
      const scanned = box.getAttribute('aria-pressed') !== 'true';
      box.setAttribute('aria-pressed', scanned);
      nameBoxes();
      if (scanned) track('caixa_bipada', { codigo: box.dataset.id });
    });
  }

  /* Stores */
  if ($('shops')) $('shops').innerHTML = ['a', 'b', 'c'].map((key) => {
    const color = `var(--color-stores-${key})`;
    const awning = [0, 1, 2, 3, 4, 5].map((i) => `<path fill="${i % 2 ? '#f3f5ef' : color}" d="M${i * 50} 40h50v56a25 25 0 0 1-50 0z"/>`).join('');
    return `<svg viewBox="0 40 300 260"><path fill="#f3f5ef" d="M14 60h272v240H14z"/><path fill="#b4c9c2" d="M36 142h132v110H36z"/><path fill="${color}" d="M190 142h74v158h-74z"/><circle cx="204" cy="224" r="4" fill="#123b3a"/><g class="awning"><path fill="#f3f5ef" d="M1 40h298v50H1z"/>${awning}</g></svg>`;
  }).join('');

  /* Ruler of the day: 9:00 to 13:00, one tick every 15 minutes. */
  if ($('ruler')) {
    const step = 42.5;
    const ticks = Array.from({ length: 16 }, (_, i) => `<path d="M${i * step} 0h3v${i % 4 ? (i % 2 ? 28 : 44) : 64}h-3z"/>${i % 4 ? '' : `<text class="ruler-text" x="${i * step + 10}" y="64">${9 + i / 4}</text>`}`).join('');
    const mark = (from, quarters, color, extra = '') => `<path ${extra} fill="var(--color-naregua-${color})" d="M${from * step} 114h${quarters * step}v96h-${quarters * step}z"/>`;
    $('ruler').innerHTML = `<svg viewBox="0 0 680 210"><path fill="var(--color-naregua-ruler)" d="M0 0h680v210H0z"/>${mark(2, 3, 'taken')}${mark(11, 2, 'taken')}${mark(6, 3, 'chosen', 'class="pick"')}<g fill="var(--color-naregua-ink)">${ticks}</g></svg>`;
  }

  /* Entrances play once. Anything already on screen stays where it is. */
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('soon');
      track('projeto_visto', { projeto: { boxes: 'mlconf', ruler: 'na-regua', shops: 'lojas' }[entry.target.id] });
      seen.unobserve(entry.target);
    }), { threshold: .25 });
    for (const el of [$('boxes'), $('ruler'), $('shops')].filter(Boolean)) {
      if (el.getBoundingClientRect().top > innerHeight) el.classList.add('soon');
      seen.observe(el);
    }
  }

  /* Language and copy */
  function setLang(lang) {
    root.lang = lang;
    $('lang').textContent = pt() ? 'English' : 'Português';
    // Texts that live in attributes: the Portuguese comes from data-pt and the English is kept in data-en.
    document.querySelectorAll('[data-pt]').forEach((el) => {
      const name = { IMG: 'alt', TITLE: 'textContent' }[el.tagName];
      const read = () => (name ? el[name] : el.getAttribute('aria-label'));
      el.dataset.en ??= read();
      const text = pt() ? el.dataset.pt : el.dataset.en;
      if (name) el[name] = text; else el.setAttribute('aria-label', text);
    });
    document.querySelectorAll('.copy').forEach((b) => { b.textContent = pt() ? 'Copiar' : 'Copy'; });
    nameBoxes();
  }
  $('lang').addEventListener('click', () => {
    const next = pt() ? 'en' : 'pt-BR';
    store.set('lang', next);
    setLang(next);
  });
  document.querySelectorAll('.copy').forEach((button) => button.addEventListener('click', async () => {
    const code = button.previousElementSibling;
    track('rodar_clicado', { onde: 'terminal' });
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = pt() ? 'Copiado' : 'Copied';
    } catch {
      getSelection().selectAllChildren(code);
      button.textContent = pt() ? 'Selecionado' : 'Selected';
    }
    setTimeout(() => { button.textContent = pt() ? 'Copiar' : 'Copy'; }, 1800);
  }));
  setLang(store.get('lang') || (navigator.language.startsWith('pt') ? 'pt-BR' : 'en'));

  /* Metrics */
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-event]');
    if (link) track(link.dataset.event, { onde: link.dataset.where });
  });
  if (METRICS.umami.src && METRICS.umami.id) {
    const script = Object.assign(document.createElement('script'), { async: true, src: METRICS.umami.src });
    script.dataset.websiteId = METRICS.umami.id;
    script.dataset.domains = 'gustaazevedo.github.io';
    script.dataset.performance = 'true';
    document.head.append(script);
  }
  function loadClarity() {
    if (window.clarity) return;
    window.clarity = function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    document.head.append(Object.assign(document.createElement('script'), { async: true, src: `https://www.clarity.ms/tag/${METRICS.clarity}` }));
  }
  // Browsers that already signal "do not share my data" are never asked.
  if (METRICS.clarity && !navigator.globalPrivacyControl) {
    const answer = store.get('recording');
    $('privacy').hidden = false;
    if (answer === 'yes') loadClarity();
    if (!answer) $('ask').hidden = false;
    $('privacy').addEventListener('click', () => { $('ask').hidden = false; $('ask').querySelector('button').focus(); });
    $('ask').addEventListener('click', (event) => {
      const button = event.target.closest('[data-answer]');
      if (!button) return;
      store.set('recording', button.dataset.answer);
      $('ask').hidden = true;
      if (button.dataset.answer === 'yes') loadClarity();
      else if (window.clarity) {
        window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
        setTimeout(() => location.reload(), 300);
      }
    });
  }
}
