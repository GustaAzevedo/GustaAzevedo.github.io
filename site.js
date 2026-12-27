{
  // Address of the Google Apps Script that writes to my spreadsheet. Empty: no form and no counting.
  const SHEET = '';

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const pt = () => root.lang === 'pt-BR';
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } }
  };
  // Only the name of the action leaves the page. Nothing is stored in the browser and nothing identifies the visitor.
  const count = (acao, detalhe = '') => {
    if (SHEET && !navigator.globalPrivacyControl) navigator.sendBeacon?.(SHEET, JSON.stringify({ acao, detalhe }));
  };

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
      if (scanned) count('caixa_bipada');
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
      count('projeto_visto', { boxes: 'mlconf', ruler: 'na-regua', shops: 'lojas' }[entry.target.id]);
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
    count('rodar_clicado', 'terminal');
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

  /* Counting */
  count('pagina_vista', document.body.dataset.page);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-event]');
    if (link) count(link.dataset.event, link.dataset.where);
  });

  /* Contact form */
  const form = $('form');
  if (form && !SHEET) form.hidden = true;
  if (form && SHEET) {
    const fields = ['nome', 'email', 'mensagem'].map((name) => form.elements[name]);
    const check = (field) => {
      const wrong = !field.value.trim() || !field.checkValidity();
      field.setAttribute('aria-invalid', wrong);
      field.toggleAttribute('aria-describedby', wrong);
      if (wrong) field.setAttribute('aria-describedby', `e-${field.name}`);
      $(`e-${field.name}`).hidden = !wrong;
      return !wrong;
    };
    fields.forEach((field) => field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') check(field); }));
    form.addEventListener('input', () => count('form_iniciado'), { once: true });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if ($('send').disabled) return;
      $('failed').hidden = true;
      const wrong = fields.filter((field) => !check(field));
      if (wrong.length) return wrong[0].focus();
      $('send').disabled = true;
      $('send').setAttribute('aria-busy', 'true');
      try {
        // Sent as plain text: Apps Script doesn't answer the extra request that browsers make before sending JSON.
        const answer = await fetch(SHEET, { method: 'POST', body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), idioma: root.lang }), signal: AbortSignal.timeout(20000) });
        if ((await answer.json()).code !== 'OK') throw new Error('not saved');
        const name = form.elements.nome.value.trim().split(/\s+/)[0];
        $('thanks').innerHTML = '<span lang="en">Thank you, </span><span lang="pt-BR">Agradeço o contato, </span>';
        $('thanks').append(`${name}.`);
        form.reset();
        form.hidden = true;
        $('done').hidden = false;
        $('done').querySelector('h3').focus();
      } catch {
        $('failed').hidden = false;
      } finally {
        $('send').disabled = false;
        $('send').removeAttribute('aria-busy');
      }
    });
    $('again').addEventListener('click', () => { $('done').hidden = true; form.hidden = false; form.elements.nome.focus(); });
  }
}
