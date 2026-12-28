{
  // Address of the Google Apps Script that writes to my spreadsheet. Empty: no form and no counting.
  const SHEET = '';

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const pt = () => root.lang === 'pt-BR';
  const store = {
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

  /* Stores: closing one never touches the others. */
  const shops = $('shops');
  function nameShops() {
    shops?.querySelectorAll('button').forEach((shop, i) => shop.setAttribute('aria-label', pt() ? `Loja ${i + 1} aberta` : `Store ${i + 1} open`));
  }
  if (shops) {
    shops.innerHTML = ['a', 'b', 'c'].map((key) => {
      const color = `var(--color-stores-${key})`;
      const awning = [0, 1, 2, 3, 4, 5].map((i) => `<path fill="${i % 2 ? '#f3f5ef' : color}" d="M${i * 50} 40h50v56a25 25 0 0 1-50 0z"/>`).join('');
      const slats = [120, 150, 180, 210, 240, 270].map((y) => `<path fill="#123b3a" opacity=".25" d="M14 ${y}h272v3H14z"/>`).join('');
      return `<button type="button" aria-pressed="true"><svg viewBox="0 40 300 260" aria-hidden="true"><path fill="#f3f5ef" d="M14 60h272v240H14z"/><path fill="#b4c9c2" d="M36 142h132v110H36z"/><path fill="${color}" d="M190 142h74v158h-74z"/><circle cx="204" cy="224" r="4" fill="#123b3a"/><g class="shutter"><path fill="#b4c9c2" d="M14 90h272v210H14z"/>${slats}</g><g class="awning"><path fill="#f3f5ef" d="M1 40h298v50H1z"/>${awning}</g></svg></button>`;
    }).join('');
    shops.addEventListener('click', (event) => {
      const shop = event.target.closest('button');
      if (shop) shop.setAttribute('aria-pressed', shop.getAttribute('aria-pressed') !== 'true');
    });
  }

  /* Ruler of the day: 9:00 to 13:00, one tick every 15 minutes. The cut takes 45 minutes. */
  const ruler = $('ruler');
  const TAKEN = [[2, 3], [11, 2]]; // start and length, in quarters of an hour
  const CUT = 3;
  const hourOf = (quarter) => `${9 + Math.floor(quarter / 4)}:${String((quarter % 4) * 15).padStart(2, '0')}`;
  function readRuler() {
    if (!ruler) return;
    const range = ruler.querySelector('input');
    const start = Number(range.value);
    const busy = TAKEN.some(([from, length]) => start < from + length && from < start + CUT);
    const time = pt() ? `Das ${hourOf(start)} às ${hourOf(start + CUT)}` : `${hourOf(start)} to ${hourOf(start + CUT)}`;
    const text = busy ? (pt() ? `${time}: já há cliente. O banco recusa a reserva.` : `${time}: someone is there. The database refuses it.`)
      : (pt() ? `${time}: livre.` : `${time}: free.`);
    ruler.classList.toggle('busy', busy);
    ruler.querySelector('.pick').style.transform = `translateX(${start * 42.5}px)`;
    ruler.querySelector('p').textContent = text;
    range.setAttribute('aria-label', pt() ? 'Início do corte de 45 minutos' : 'Start of the 45-minute cut');
    range.setAttribute('aria-valuetext', text);
  }
  if (ruler) {
    const step = 42.5;
    const ticks = Array.from({ length: 16 }, (_, i) => `<path d="M${i * step} 0h3v${i % 4 ? (i % 2 ? 28 : 44) : 64}h-3z"/>${i % 4 ? '' : `<text class="ruler-text" x="${i * step + 10}" y="64">${9 + i / 4}</text>`}`).join('');
    const mark = (from, quarters, color, extra = '') => `<path ${extra} fill="var(--color-naregua-${color})" d="M${from * step} 114h${quarters * step}v93h-${quarters * step}z"/>`;
    ruler.innerHTML = `<input type="range" min="0" max="13" value="6"><svg viewBox="0 0 680 210" aria-hidden="true"><path fill="var(--color-naregua-ruler)" d="M0 0h680v210H0z"/>${TAKEN.map(([from, length]) => mark(from, length, 'taken')).join('')}<g fill="var(--color-naregua-ink)">${ticks}</g>${mark(0, CUT, 'chosen', 'class="pick"')}</svg><p aria-hidden="true"></p>`;
    ruler.querySelector('input').addEventListener('input', readRuler);
    ruler.querySelector('input').addEventListener('change', () => count('regua_usada'));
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

  /* Language, theme and menu. English is the default; the choice is remembered in this browser only. */
  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const SUN = icon('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>');
  const MOON = icon('<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2z"/>');
  $('tools').innerHTML = `<select id="lang"><option value="en" lang="en">English</option><option value="pt-BR" lang="pt-BR">Português</option></select>
    <button type="button" class="tool" id="theme"></button><button type="button" class="tool" id="open-menu" aria-haspopup="dialog">${icon('<path d="M4 8h16M4 16h16"/>')}</button>`;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const dark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : system.matches);
  const themeName = () => (dark() ? (pt() ? 'Usar tema claro' : 'Use light theme') : (pt() ? 'Usar tema escuro' : 'Use dark theme'));
  function nameTheme() {
    $('theme').innerHTML = dark() ? SUN : MOON;
    $('theme').setAttribute('aria-label', themeName());
    $('theme').title = themeName();
  }
  function swapTheme() {
    root.dataset.theme = dark() ? 'light' : 'dark';
    store.set('theme', root.dataset.theme);
    nameTheme();
    count('tema_trocado', root.dataset.theme);
  }
  system.addEventListener('change', nameTheme);
  $('theme').addEventListener('click', swapTheme);

  const menu = document.createElement('dialog');
  menu.className = 'menu';
  menu.innerHTML = `<div class="find"><input type="text" enterkeyhint="go" autocomplete="off"><button type="button" class="close">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div><ul></ul><p class="none quiet" role="status"></p>`;
  document.body.append(menu);
  const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // [English, Portuguese, address or action, hint]
  const places = () => [
    ['Work', 'Projetos', '/#work'],
    ['MLConf', 'MLConf', '/mlconf/', 'Java, Angular'],
    ['Na Régua', 'Na Régua', '/na-regua/', 'Java, PostgreSQL'],
    ['Experience', 'Experiência', '/#experience'],
    ['How I work', 'Como trabalho', '/#how'],
    ['Contact', 'Contato', '/#contact'],
    ['GitHub', 'GitHub', 'https://github.com/GustaAzevedo'],
    ['LinkedIn', 'LinkedIn', 'https://www.linkedin.com/in/gustavo-az-azevedo/'],
    [themeName(), themeName(), swapTheme],
    ['Mudar para português', 'Switch to English', () => chooseLang(pt() ? 'en' : 'pt-BR')]
  ];
  function fillMenu() {
    const wanted = plain(menu.querySelector('input').value.trim());
    const found = places().filter((place) => plain(`${place[0]} ${place[1]} ${place[3] ?? ''}`).includes(wanted));
    menu.querySelector('ul').replaceChildren(...found.map(([en, br, go, hint]) => {
      const item = document.createElement(typeof go === 'string' ? 'a' : 'button');
      item.textContent = pt() ? br : en;
      if (hint) item.append(Object.assign(document.createElement('small'), { textContent: hint }));
      if (typeof go === 'string') item.href = go; else item.type = 'button';
      item.addEventListener('click', () => { menu.close(); if (typeof go !== 'string') go(); });
      const row = document.createElement('li');
      row.append(item);
      return row;
    }));
    menu.querySelector('.none').textContent = found.length ? '' : pt() ? 'Nada encontrado. Tente outra palavra.' : 'Nothing found. Try another word.';
  }
  function openMenu() {
    menu.querySelector('input').value = '';
    fillMenu();
    menu.showModal();
    count('menu_aberto');
  }
  $('open-menu').addEventListener('click', openMenu);
  menu.querySelector('.close').addEventListener('click', () => menu.close());
  menu.querySelector('input').addEventListener('input', fillMenu);
  menu.addEventListener('click', (event) => { if (event.target === menu) menu.close(); });
  menu.addEventListener('keydown', (event) => {
    const items = [...menu.querySelectorAll('li>*')];
    if (event.key === 'Enter' && event.target.matches('input')) { event.preventDefault(); items[0]?.click(); }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const next = items.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
    (next < 0 ? menu.querySelector('input') : items[Math.min(next, items.length - 1)])?.focus();
  });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (menu.open) menu.close(); else openMenu();
    }
  });

  /* My time next to the visitor's. It is calculated here, and nothing is sent. */
  function tellTime() {
    if (!$('clock')) return;
    const now = new Date();
    const time = now.toLocaleTimeString(pt() ? 'pt-BR' : 'en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', minute: '2-digit' });
    const gap = (now.getTimezoneOffset() - 180) / 60; // Brasília is UTC-3
    const hours = Math.abs(gap);
    const size = hours.toLocaleString(root.lang);
    const text = !gap ? (pt() ? 'o mesmo horário que o seu' : 'the same time as yours')
      : pt() ? `${size} ${hours < 2 ? 'hora' : 'horas'} ${gap > 0 ? 'à frente' : 'atrás'} de você` : `${size} ${hours === 1 ? 'hour' : 'hours'} ${gap > 0 ? 'ahead of' : 'behind'} you`;
    $('clock').textContent = pt() ? `Aqui no Brasil são ${time}, ${text}.` : `It is ${time} here in Brazil, ${text}.`;
  }
  setInterval(tellTime, 30000);

  function setLang(lang) {
    root.lang = lang;
    $('lang').value = lang;
    $('lang').setAttribute('aria-label', pt() ? 'Idioma' : 'Language');
    $('open-menu').setAttribute('aria-label', pt() ? 'Abrir menu' : 'Open menu');
    $('open-menu').title = `Menu (${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl+'}K)`;
    menu.setAttribute('aria-label', 'Menu');
    menu.querySelector('.close').setAttribute('aria-label', pt() ? 'Fechar' : 'Close');
    menu.querySelector('input').setAttribute('aria-label', pt() ? 'Buscar no site' : 'Search this site');
    menu.querySelector('input').placeholder = pt() ? 'Para onde você quer ir?' : 'Where do you want to go?';
    // Texts that live in attributes: the Portuguese comes from data-pt and the English is kept in data-en.
    document.querySelectorAll('[data-pt]').forEach((el) => {
      const name = { IMG: 'alt', TITLE: 'textContent' }[el.tagName];
      const read = () => (name ? el[name] : el.getAttribute('aria-label'));
      el.dataset.en ??= read();
      const text = pt() ? el.dataset.pt : el.dataset.en;
      if (name) el[name] = text; else el.setAttribute('aria-label', text);
    });
    document.querySelectorAll('.copy').forEach((b) => { b.textContent = pt() ? 'Copiar' : 'Copy'; });
    nameBoxes(); nameShops(); readRuler(); nameTheme(); tellTime();
  }
  function chooseLang(lang) {
    store.set('lang', lang);
    setLang(lang);
    count('idioma_trocado', lang);
  }
  $('lang').addEventListener('change', () => chooseLang($('lang').value));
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
  setLang(root.lang === 'pt-BR' ? 'pt-BR' : 'en'); // the script in <head> already read the saved choice

  /* Counting */
  count('pagina_vista', document.body.dataset.page);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-event]');
    if (link) count(link.dataset.event, link.dataset.where);
  });

  /* Contact form */
  const form = $('form');
  if (!SHEET) {
    document.querySelectorAll('.counting').forEach((el) => { el.hidden = true; });
    if (form) { form.hidden = true; $('linkedin').className = 'btn'; }
  }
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
