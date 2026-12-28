{
  // Address of the Google Apps Script that writes to my spreadsheet. Empty: no form and no counting.
  const SHEET = '';
  // My Cal.com page, like https://cal.com/name. It needs two events: /intro (15 minutes) and /project (30). Empty: no booking.
  const CAL = '';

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

  const icon = (d) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const PAUSE = icon('<path d="M9 5v14M15 5v14"/>');
  const PLAY = icon('<path d="M7 4l13 8-13 8z"/>');
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === 'less';

  /* Boxes: scanning one changes what the MLConf screen shows. */
  const boxes = [...document.querySelectorAll('.box')];
  const RESULTS = { match: ['on the list', 'na lista'], repeat: ['already scanned', 'já lido'], extra: ['not on the list', 'fora da lista'] };
  function nameBoxes() {
    for (const [i, box] of boxes.entries()) {
      const result = box.getAttribute('aria-pressed') === 'true' ? `, ${RESULTS[box.dataset.shows][pt() ? 1 : 0]}` : '';
      box.setAttribute('aria-label', `${pt() ? 'Ler a caixa' : 'Scan box'} ${i + 1}, ${box.dataset.id}${result}`);
    }
  }
  for (const box of boxes) box.addEventListener('click', () => {
    boxes.forEach((one) => one.setAttribute('aria-pressed', one === box));
    document.querySelectorAll('#screens img').forEach((screen) => screen.toggleAttribute('data-off', screen.dataset.state !== box.dataset.shows));
    nameBoxes();
    $('scanned').textContent = `${box.dataset.id}: ${RESULTS[box.dataset.shows][pt() ? 1 : 0]}`;
    count('caixa_bipada');
  });

  /* Stores: closing one never touches the others. */
  const shops = $('shops');
  function nameShops() {
    shops?.querySelectorAll('button').forEach((shop, i) => shop.setAttribute('aria-label', pt() ? `Loja ${i + 1} aberta` : `Store ${i + 1} open`));
  }
  if (shops) {
    shops.innerHTML = ['#f2785c', '#f4c95d', '#8cc7b5'].map((color) => {
      const awning = [0, 1, 2, 3, 4, 5].map((i) => `<path fill="${i % 2 ? '#f3f5ef' : color}" d="M${i * 50} 40h50v56a25 25 0 0 1-50 0z"/>`).join('');
      const slats = [120, 150, 180, 210, 240, 270].map((y) => `<path fill="#123b3a" opacity=".25" d="M14 ${y}h272v3H14z"/>`).join('');
      return `<button type="button" aria-pressed="true"><svg viewBox="0 40 300 260" aria-hidden="true"><path fill="#f3f5ef" d="M14 60h272v240H14z"/><path fill="#b4c9c2" d="M36 142h132v110H36z"/><path fill="${color}" d="M190 142h74v158h-74z"/><circle cx="204" cy="224" r="4" fill="#123b3a"/><g class="shutter"><path fill="#b4c9c2" d="M14 90h272v210H14z"/>${slats}</g><g class="awning"><path fill="#f3f5ef" d="M1 40h298v50H1z"/>${awning}</g></svg></button>`;
    }).join('');
    shops.addEventListener('click', (event) => {
      const shop = event.target.closest('button');
      if (shop) shop.setAttribute('aria-pressed', shop.getAttribute('aria-pressed') !== 'true');
    });
  }

  /* Ruler of the day, one tick every 15 minutes. A haircut takes 45. The input lies over the drawing, so touch and arrow keys work too. */
  const ruler = $('ruler');
  const CUT = 3;
  const TAKEN = [[2, 3], [11, 3], [18, 5], [29, 3]]; // start and length, in quarters of an hour
  const small = matchMedia('(max-width: 767px)');
  const quarters = () => (small.matches ? 16 : 36);
  const hourOf = (quarter) => `${9 + Math.floor(quarter / 4)}:${String((quarter % 4) * 15).padStart(2, '0')}`;
  function drawRuler() {
    if (!ruler) return;
    const total = quarters();
    const at = (quarter) => `${(quarter / total) * 100}%`;
    ruler.innerHTML = `<div class="words"><p class="hint"></p><p class="hint num" aria-hidden="true"></p></div><div class="day" style="--quarters:${total}"><span class="ticks"></span>${
      Array.from({ length: total / 4 }, (_, i) => `<b class="num" aria-hidden="true" style="left:${at(i * 4)}">${9 + i}</b>`).join('')}${
      TAKEN.filter(([from]) => from < total).map(([from, length]) => `<i style="left:${at(from)};width:${at(length)}"></i>`).join('')
      }<i class="pick num" style="width:${at(CUT)}"></i><input type="range" min="0" max="${total - CUT}" value="7"></div>`;
    ruler.querySelector('input').addEventListener('input', readRuler);
    ruler.querySelector('input').addEventListener('change', () => count('regua_usada'));
    readRuler();
  }
  function readRuler() {
    if (!ruler) return;
    const range = ruler.querySelector('input');
    const start = Number(range.value);
    const busy = TAKEN.some(([from, length]) => start < from + length && from < start + CUT);
    const time = `${hourOf(start)} ${pt() ? 'às' : 'to'} ${hourOf(start + CUT)}`;
    const text = busy ? (pt() ? `${time} está ocupado. No sistema real, o banco recusa.` : `${time} is taken. In the real system, the database refuses it.`) : (pt() ? `${time} está livre` : `${time} is free`);
    const pick = ruler.querySelector('.pick');
    ruler.classList.toggle('busy', busy);
    pick.style.left = `${(start / quarters()) * 100}%`;
    pick.textContent = hourOf(start);
    const [say, answer] = ruler.querySelectorAll('.words p');
    say.textContent = pt() ? 'Arraste o corte até um horário ocupado' : 'Drag the haircut onto a time that is taken';
    answer.textContent = text;
    range.setAttribute('aria-label', pt() ? 'Início do corte de 45 minutos' : 'Start of the 45-minute haircut');
    range.setAttribute('aria-valuetext', text);
  }
  drawRuler();
  small.addEventListener('change', drawRuler);

  /* Entrances play once. Anything already on screen stays where it is. */
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add('seen');
      target.classList.remove('soon');
      const project = ['ml', 'nr', 'st'].find((key) => target.classList.contains(key));
      if (project) count('projeto_visto', { ml: 'mlconf', nr: 'na-regua', st: 'lojas' }[project]);
      seen.unobserve(target);
    }), { threshold: .08 });
    for (const el of document.querySelectorAll('.stage, .jobs > li, .proof li, .view figure, .proofs li, .road li, .row')) {
      if (el.getBoundingClientRect().top > innerHeight) el.classList.add('soon');
      seen.observe(el);
    }
  }

  /* Films start only on screen, and only for who accepts motion. The button always works. */
  const film = document.querySelector('.film video');
  const filmButton = document.querySelector('.play');
  function nameFilm() {
    if (film) filmButton.innerHTML = film.paused ? `${PLAY}${pt() ? 'Assistir' : 'Play'}` : `${PAUSE}${pt() ? 'Pausar' : 'Pause'}`;
  }
  if (film) {
    let chosen = calm();
    addEventListener('reading', () => { if (calm()) { chosen = true; film.pause(); } });
    film.controls = false;
    if (matchMedia('(max-width: 767px)').matches) film.poster = film.dataset.phone;
    film.addEventListener('play', nameFilm);
    film.addEventListener('pause', nameFilm);
    filmButton.addEventListener('click', () => { chosen = true; if (film.paused) film.play(); else film.pause(); });
    new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) film.pause(); else if (!chosen) film.play().catch(() => { /* the browser blocked it, and the button is there */ });
    }, { threshold: .4 }).observe(film);
  }

  /* Language, theme and menu. English is the default; the choice is remembered in this browser only. */
  const SUN = icon('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>');
  const MOON = icon('<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2z"/>');
  $('tools').innerHTML = `<div class="lang" role="group"><button type="button" data-lang="en" lang="en" aria-label="EN, English">EN</button><button type="button" data-lang="pt-BR" lang="pt-BR" aria-label="PT, Português">PT</button></div>
    <button type="button" class="tool aa" id="open-reading" popovertarget="reading">Aa</button><button type="button" class="tool theme" id="theme"></button><button type="button" class="tool" id="open-menu" aria-haspopup="dialog">${icon('<path d="M4 8h16M4 16h16"/>')}</button>`;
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

  /* Reading panel: size, contrast, spacing and motion. The choices stay in this browser. */
  const CHOICES = [
    ['text', ['Text size', 'Tamanho do texto'], [['', 'Normal', 'Normal'], ['large', 'Large', 'Grande'], ['larger', 'Larger', 'Maior']]],
    ['space', ['Spacing', 'Espaço'], [['', 'Normal', 'Normal'], ['roomy', 'More open', 'Mais aberto']]],
    ['contrast', ['Contrast', 'Contraste'], [['', 'Normal', 'Normal'], ['more', 'More', 'Mais']]],
    ['motion', ['Motion', 'Movimento'], [['', 'As on my device', 'Como no aparelho'], ['less', 'Less', 'Menos']]]
  ];
  const both = (en, br) => `<span lang="en">${en}</span><span lang="pt-BR">${br}</span>`;
  const reading = document.createElement('div');
  reading.className = 'reading';
  reading.id = 'reading';
  reading.popover = 'auto';
  reading.setAttribute('role', 'dialog');
  reading.innerHTML = `<h2>${both('Reading', 'Leitura')}</h2>${CHOICES.map(([key, [en, br], options]) => `<fieldset><legend>${both(en, br)}</legend><div class="set">${options.map(([value, one, um]) => `<label><input type="radio" name="read-${key}" value="${value}" ${(root.dataset[key] ?? '') === value ? 'checked' : ''}>${both(one, um)}</label>`).join('')}</div></fieldset>`).join('')}<p class="small quiet">${both('Your choices stay in this browser.', 'Suas escolhas ficam neste navegador.')} <a href="/accessibility/">${both('What was checked here', 'O que foi conferido aqui')}</a></p>`;
  $('tools').after(reading);
  reading.addEventListener('change', ({ target }) => {
    const key = target.name.slice(5);
    if (target.value) root.dataset[key] = target.value; else delete root.dataset[key];
    store.set('reading', JSON.stringify(Object.fromEntries(CHOICES.map(([one]) => [one, root.dataset[one]]).filter(([, value]) => value))));
    dispatchEvent(new Event('reading'));
  });
  function nameReading() {
    reading.setAttribute('aria-label', pt() ? 'Leitura' : 'Reading');
    $('open-reading').setAttribute('aria-label', pt() ? 'Aa, ajustes de leitura' : 'Aa, reading settings');
    $('open-reading').title = pt() ? 'Ajustes de leitura' : 'Reading settings';
  }

  const menu = document.createElement('dialog');
  menu.className = 'menu';
  menu.innerHTML = `<div class="find"><input type="text" enterkeyhint="go" autocomplete="off"><button type="button" class="tool close">${icon('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div><ul></ul><p class="found sr" role="status"></p><p class="none quiet" role="status"></p>`;
  document.body.append(menu);
  const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // [English, Portuguese, address or action, hint]
  const places = () => [
    ['Work', 'Projetos', '/#work'],
    ['MLConf', 'MLConf', '/mlconf/', 'Java, Angular'],
    ['Na Régua', 'Na Régua', '/na-regua/', 'Java, PostgreSQL'],
    ['Notes', 'Notas', '/notes/', pt() ? 'Ideia, especificação, construção' : 'Idea, spec, build'],
    ['About and experience', 'Sobre e experiência', '/about/', 'Senior, Java'],
    ['Accessibility', 'Acessibilidade', '/accessibility/'],
    ['Contact', 'Contato', '/#contact'],
    ['GitHub', 'GitHub', 'https://github.com/GustaAzevedo'],
    ['LinkedIn', 'LinkedIn', 'https://www.linkedin.com/in/gustavo-az-azevedo/'],
    [themeName(), themeName(), swapTheme],
    ['Mudar para português', 'Switch to English', swapLang]
  ];
  let library = [];
  let telling;
  let asked = false;
  const swapLang = () => chooseLang(pt() ? 'en' : 'pt-BR');
  function fillMenu() {
    const wanted = plain(menu.querySelector('input').value.trim());
    const written = library.filter((note) => wanted ? plain(`${note.title.en} ${note.title.pt} ${note.words.en} ${note.words.pt}`).includes(wanted) : true)
      .map((note) => [note.title.en, note.title.pt, note.url, pt() ? `Nota, ${note.theme.pt}` : `Note, ${note.theme.en}`]);
    const found = [...places().filter((place) => plain(`${place[0]} ${place[1]} ${place[3] ?? ''}`).includes(wanted)), ...written];
    menu.querySelector('ul').replaceChildren(...found.map(([en, br, go, hint]) => {
      const item = document.createElement(typeof go === 'string' ? 'a' : 'button');
      item.textContent = pt() ? br : en;
      if (hint) item.append(Object.assign(document.createElement('small'), { textContent: hint }));
      if (typeof go === 'string') item.href = go; else item.type = 'button';
      if (go === swapLang) item.lang = pt() ? 'en' : 'pt-BR';
      item.addEventListener('click', () => { menu.close(); if (typeof go !== 'string') go(); });
      const row = document.createElement('li');
      row.append(item);
      return row;
    }));
    menu.querySelector('.none').textContent = found.length ? '' : pt() ? 'Nada encontrado. Tente outra palavra.' : 'Nothing found. Try another word.';
    const first = found[0]?.[pt() ? 1 : 0];
    // The list changes at once. It is only read aloud when the typing stops.
    clearTimeout(telling);
    telling = setTimeout(() => { menu.querySelector('.found').textContent = !wanted || !first ? '' : pt() ? `${found.length} ${found.length === 1 ? 'resultado' : 'resultados'}. Enter abre ${first}.` : `${found.length} ${found.length === 1 ? 'result' : 'results'}. Enter opens ${first}.`; }, 600);
  }
  function openMenu() {
    menu.querySelector('input').value = '';
    fillMenu();
    menu.showModal();
    if (!asked) { asked = true; fetch('/notes/index.json').then((answer) => answer.json()).then((all) => { library = all; if (menu.open) fillMenu(); }).catch(() => { asked = false; }); }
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
    document.querySelectorAll('.lang button').forEach((button) => button.setAttribute('aria-pressed', button.dataset.lang === lang));
    document.querySelector('.lang').setAttribute('aria-label', pt() ? 'Idioma' : 'Language');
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
    // Every screen of the products has a twin in Portuguese, with "-pt" at the end of the name.
    const twin = (address) => address.replace(/(-pt)?(\.\w+)$/, pt() ? '-pt$2' : '$2');
    document.querySelectorAll('img[data-pt], .film video, picture source, .film source').forEach((el) => {
      for (const name of ['src', 'srcset', 'poster']) if (el.hasAttribute(name)) el.setAttribute(name, twin(el.getAttribute(name)));
    });
    if (film && film.currentSrc && twin(film.currentSrc) !== film.currentSrc) { const playing = !film.paused; film.load(); if (playing) film.play().catch(() => {}); }
    document.querySelectorAll('[data-feed]').forEach((el) => { el.href = pt() ? '/notes/feed-pt.xml' : '/notes/feed.xml'; });
    document.querySelectorAll('.copy').forEach((b) => { b.textContent = pt() ? 'Copiar' : 'Copy'; });
    nameBoxes(); nameReading(); nameHints(); nameShops(); readRuler(); nameFilm(); nameTheme(); tellTime();
  }
  function chooseLang(lang) {
    store.set('lang', lang);
    setLang(lang);
    count('idioma_trocado', lang);
  }
  document.querySelector('.lang').addEventListener('click', ({ target }) => { if (target.dataset.lang) chooseLang(target.dataset.lang); });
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
  /* Contact. With an address connected, the message is sent from here. Without one, it is copied and LinkedIn opens. */
  const form = $('form');
  const HINTS = {
    opportunity: [['Team', 'Time'], ['Technologies', 'Tecnologias'], ['Place and hours', 'Local e horário'], ['How we would work', 'Como seria o trabalho']],
    improve: [['What it does', 'O que ele faz'], ['What gets in the way', 'O que incomoda'], ['Who uses it', 'Quem usa']],
    create: [['For whom', 'Para quem'], ['The problem', 'O problema'], ['By when', 'Até quando']],
    note: [['What helped', 'O que ajudou'], ['What was unclear', 'O que ficou confuso'], ['A subject I want', 'Um tema que quero ler']]
  };
  const SAY = { useful: ['What helped', 'O que ajudou'], unclear: ['What was unclear', 'O que ficou confuso'], disagree: ['I disagree with', 'Eu discordo de'], barrier: ['A barrier on the site', 'Uma barreira no site'] };
  const topic = () => form.elements.tipo.value;
  const field = () => form.elements.mensagem;
  const filled = (label) => new RegExp(`(^|\\n)${label}:[ \\t]*\\S`).test(field().value);
  /* Labels and lines that the page wrote do not count as a message. */
  const own = () => {
    const labels = [...Object.values(HINTS).flat(2), ...Object.values(SAY).flat()];
    return field().value.split('\n').some((line) => {
      const label = labels.find((one) => line.startsWith(`${one}:`));
      return !/^(Note|Nota|Subject|Tema): /.test(line) && (label ? line.slice(label.length + 1) : line).trim();
    });
  };
  const NOTE_LIMIT = 200; // an invitation note on LinkedIn, on a free account
  function fits() {
    const long = !SHEET && field().value.trim().length > NOTE_LIMIT;
    const text = !long ? '' : pt() ? 'Está maior que a nota de um convite no LinkedIn, que costuma ir até 200 caracteres. Em uma mensagem, cabe.' : 'This is longer than an invitation note on LinkedIn, which usually takes up to 200 characters. It fits in a message.';
    if ($('fits').textContent !== text) $('fits').textContent = text;
  }
  function nameHints() {
    if (!form) return;
    $('hints').innerHTML = HINTS[topic()].map((label, i) => `<button type="button" data-i="${i}">${label[pt() ? 1 : 0]}</button>`).join('');
    markHints();
  }
  function markHints() {
    const labels = HINTS[topic()];
    let n = 0;
    [...$('hints').children].forEach((button, i) => {
      const ready = labels[i].some(filled);
      if (ready) n += 1;
      button.toggleAttribute('data-done', ready);
      button.setAttribute('aria-label', `${button.textContent}${ready ? (pt() ? ', preenchido' : ', filled in') : ''}`);
    });
    const text = !n ? '' : n === labels.length ? (pt() ? 'Tenho tudo para responder bem.' : 'That is all I need to answer well.') : (pt() ? `${n} de ${labels.length}. Já ajuda bastante, e o resto é opcional.` : `${n} of ${labels.length}. That already helps, and the rest is optional.`);
    if ($('ready').textContent !== text) $('ready').textContent = text;
    fits();
  }
  if (form) {
    document.querySelectorAll('[data-on]').forEach((el) => { el.hidden = (el.dataset.on === 'sheet') !== Boolean(SHEET); });
    $('who').hidden = !SHEET;
    // Shows only what is connected: the calendar, the message or a choice between them.
    const draw = () => {
      const call = CAL && topic() !== 'note' && form.elements.via.value === 'call';
      $('ways').hidden = !CAL || topic() === 'note';
      $('by-call').hidden = !call;
      $('by-email').hidden = !!call;
      form.querySelectorAll('[data-topic]').forEach((el) => { el.hidden = el.dataset.topic !== topic(); });
      form.querySelectorAll('[data-minutes]').forEach((el) => { el.textContent = topic() === 'opportunity' ? 15 : 30; });
      if (CAL) $('book').href = `${CAL}/${topic() === 'opportunity' ? 'intro' : 'project'}`;
      $('copied').textContent = '';
      nameHints();
    };
    form.addEventListener('change', (event) => { if (event.target.type === 'radio') draw(); });
    $('hints').addEventListener('click', ({ target }) => {
      const button = target.closest('button');
      if (!button) return;
      const box = field();
      const label = HINTS[topic()][button.dataset.i].find((one) => box.value.includes(`${one}:`)) ?? HINTS[topic()][button.dataset.i][pt() ? 1 : 0];
      const there = box.value.indexOf(`${label}:`);
      if (there < 0) box.value = `${box.value.trimEnd()}${box.value.trim() ? '\n' : ''}${label}: `;
      const end = there < 0 ? box.value.length : (box.value.indexOf('\n', there) + 1 || box.value.length + 1) - 1;
      box.focus();
      box.setSelectionRange(end, end);
      markHints();
    });
    field().addEventListener('input', () => { markHints(); $('copied').textContent = ''; });

    const fields = (SHEET ? ['mensagem', 'nome', 'email'] : ['mensagem']).map((name) => form.elements[name]);
    const check = (one) => {
      const wrong = !(one === field() ? own() : one.value.trim()) || !one.checkValidity();
      one.setAttribute('aria-invalid', wrong);
      if (wrong) one.setAttribute('aria-describedby', `e-${one.name}`); else one.removeAttribute('aria-describedby');
      $(`e-${one.name}`).hidden = !wrong;
      return !wrong;
    };
    fields.forEach((one) => one.addEventListener('input', () => { if (one.getAttribute('aria-invalid') === 'true') check(one); }));
    $('by-email').addEventListener('input', () => count('form_iniciado'), { once: true });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if ($('by-email').hidden || $('send').getAttribute('aria-disabled')) return;
      $('failed').hidden = true;
      const wrong = fields.filter((one) => !check(one));
      if (wrong.length) return wrong[0].focus();
      if (!SHEET) {
        count('contato_clicado', 'linkedin');
        // The copy starts before the new tab takes the focus away.
        const copy = navigator.clipboard ? navigator.clipboard.writeText(field().value.trim()) : Promise.reject();
        const tab = window.open('https://www.linkedin.com/in/gustavo-az-azevedo/', '_blank');
        if (tab) tab.opener = null;
        try {
          await copy;
          $('copied').textContent = tab ? (pt() ? 'Copiado. Cole no LinkedIn, na aba que abriu.' : 'Copied. Paste it on LinkedIn, in the tab that opened.') : (pt() ? 'Copiado. Abra meu LinkedIn pelo link desta página e cole.' : 'Copied. Open my LinkedIn from the link on this page and paste it.');
        } catch {
          field().select();
          $('copied').textContent = pt() ? 'Seu navegador não deixou copiar. O texto está selecionado: copie e cole no LinkedIn.' : 'Your browser did not allow the copy. The text is selected: copy it and paste it on LinkedIn.';
        }
        return;
      }
      $('send').setAttribute('aria-disabled', 'true');
      $('send').setAttribute('aria-busy', 'true');
      try {
        // Sent as plain text: Apps Script doesn't answer the extra request that browsers make before sending JSON.
        const answer = await fetch(SHEET, { method: 'POST', body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), idioma: root.lang }), signal: AbortSignal.timeout(20000) });
        if ((await answer.json()).code !== 'OK') throw new Error('not saved');
        const name = form.elements.nome.value.trim().split(/\s+/)[0];
        $('thanks').innerHTML = '<span lang="en">Thank you, </span><span lang="pt-BR">Agradeço o contato, </span>';
        $('thanks').append(`${name}.`);
        form.reset();
        form.elements.via.value = 'email';
        draw();
        form.hidden = true;
        $('done').hidden = false;
        $('done').querySelector('h3').focus();
      } catch {
        $('failed').hidden = false;
      } finally {
        $('send').removeAttribute('aria-disabled');
        $('send').removeAttribute('aria-busy');
      }
    });
    $('again').addEventListener('click', () => { $('done').hidden = true; form.hidden = false; form.elements.mensagem.focus(); });

    /* A note or a coming subject can bring the visitor here with the first line written. Only known values are used. */
    const from = new URLSearchParams(location.search);
    if (from.get('topic') === 'note') {
      form.elements.tipo.value = 'note';
      const say = Object.hasOwn(SAY, from.get('say')) && SAY[from.get('say')];
      const lines = [];
      if (/^[a-z-]{1,40}$/.test(from.get('note') ?? '')) lines.push(`${pt() ? 'Nota' : 'Note'}: ${location.origin}/notes/${from.get('note')}/`);
      if (from.get('title')) lines.push(`${pt() ? 'Tema' : 'Subject'}: ${from.get('title').slice(0, 120)}`);
      if (say) lines.push(`${say[pt() ? 1 : 0]}: `);
      field().value = lines.join('\n');
    }
    draw();
  }

  setLang(root.lang === 'pt-BR' ? 'pt-BR' : 'en'); // the script in <head> already read the saved choice

  /* Counting */
  count('pagina_vista', document.body.dataset.page);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-event]');
    if (link) count(link.dataset.event, link.dataset.where);
  });

  /* Contact. With an address connected, the message is sent from here. Without one, it is copied and LinkedIn opens. */
  if (!SHEET) document.querySelectorAll('.counting').forEach((el) => { el.hidden = true; });
}
