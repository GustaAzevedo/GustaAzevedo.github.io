{
  const both = ([en, pt]) => `<span lang="en">${en}</span><span lang="pt-BR">${pt}</span>`;
  const pt = () => document.documentElement.lang === 'pt-BR';
  const now = (pair) => pair[pt() ? 1 : 0];
  const press = (all, one) => all.forEach((b) => b.setAttribute('aria-pressed', b === one));
  // Without the library, or for who asked for less motion, everything works and nothing moves.
  const M = () => (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'less' ? null : window.Motion);
  const EASE = [0.2, 0.8, 0.2, 1];
  const enter = (el) => M()?.animate(el, { opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { duration: 0.32, ease: EASE });

  /* The line of the page fills with the reading, and the headings light up as it passes. */
  const article = document.querySelector('.article');
  if (article) {
    const fill = article.querySelector('.rail i');
    const heads = [...article.querySelectorAll('.h')];
    if (M()) M()?.scroll((progress) => {
      fill.style.transform = `scaleY(${progress})`;
      const reach = article.getBoundingClientRect().top + progress * article.offsetHeight;
      heads.forEach((h) => h.classList.toggle('past', h.getBoundingClientRect().top < reach));
    }, { target: article, offset: ['start 0.6', 'end end'] });
    else heads.forEach((h) => h.classList.add('past'));
  }

  /* Figure 1. The size of the change decides where it stops, and each stop says who it protects. */
  const line = document.getElementById('line');
  if (line) {
    const STOPS = [
      { name: ['Discovery', 'Discovery'], out: ['One page: the pain, who feels it and what stays out', 'Uma página: a dor, quem sente e o que fica de fora'], when: ['Someone real confirms the pain', 'Alguém real confirma a dor'], who: ['A person', 'Uma pessoa'], left: ['The people nobody listened to', 'Quem ninguém ouviu'], sizes: 'normal risky' },
      { name: ['Design', 'Design'], out: ['The screens of the main path', 'As telas do caminho principal'], when: ['They are approved, before any code', 'São aprovadas, antes de qualquer código'], who: ['A person', 'Uma pessoa'], left: ['People who can’t tell two colors apart', 'Quem não distingue duas cores'], sizes: 'normal risky' },
      { name: ['Spec', 'Especificação'], out: ['What must be true, each line with its proof', 'O que precisa ser verdade, cada linha com sua prova'], when: ['No line is left without proof', 'Nenhuma linha fica sem prova'], who: ['AI writes, a person approves', 'A IA escreve, uma pessoa aprova'], left: ['People who don’t use a mouse, if no line asks for the keyboard', 'Quem não usa mouse, se nenhuma linha pede o teclado'], sizes: 'normal risky' },
      { name: ['Build', 'Construção'], out: ['Small slices that work', 'Pedaços pequenos que funcionam'], when: ['Tests pass, and a reviewer who did not write it finds nothing serious', 'Os testes passam, e um revisor que não escreveu não acha nada grave'], who: ['Automatic checks', 'Verificações automáticas'], left: ['People who hear the screen, if buttons have no name', 'Quem ouve a tela, se os botões não têm nome'], sizes: 'small normal risky' },
      { name: ['Release', 'Entrega'], out: ['The new version, online', 'A versão nova, no ar'], when: ['The published page was opened and tested', 'A página publicada foi aberta e testada'], who: ['A person', 'Uma pessoa'], left: ['People with an old phone or a slow connection', 'Quem tem celular antigo ou internet lenta'], sizes: 'small normal risky' },
      { name: ['Learning', 'Aprendizado'], out: ['A mistake turned into a test, a rule or a lock', 'Um erro que virou teste, regra ou trava'], when: ['There was something to learn', 'Havia algo a aprender'], who: ['AI proposes, a person approves', 'A IA propõe, uma pessoa aprova'], left: ['The next person to hit the same barrier', 'A próxima pessoa a encontrar a mesma barreira'], sizes: 'risky' }
    ];
    const LABELS = [['What comes out', 'O que sai daqui'], ['It moves on when', 'Só avança quando'], ['Who decides', 'Quem decide'], ['Who may be left out if you skip it', 'Quem pode ficar de fora se você pular']];
    const stops = line.querySelector('.stops');
    const sizes = [...line.querySelectorAll('[data-size]')];
    let size = 'risky';
    let at = 0;
    stops.innerHTML = STOPS.map(({ name }) => `<button type="button">${both(name)}</button>`).join('') + '<i class="train"></i>';
    const buttons = [...stops.querySelectorAll('button')];
    const train = stops.querySelector('.train');
    const place = (i) => `translate(${buttons[i].offsetLeft - buttons[0].offsetLeft}px, ${buttons[i].offsetTop - buttons[0].offsetTop}px)`;
    let from = 0;
    const draw = (moved = true) => {
      const { out, when, who, left, sizes: used } = STOPS[at];
      buttons.forEach((b, i) => {
        const skipped = !STOPS[i].sizes.includes(size);
        b.toggleAttribute('data-skip', skipped);
        b.setAttribute('aria-pressed', i === at);
        b.innerHTML = `<span>${both(STOPS[i].name)}${skipped ? `<span class="sr">${both([', can be skipped', ', pode pular'])}</span>` : ''}</span>`;
      });
      const here = used.includes(size);
      const shown = here ? [out, when, who, left] : [['This change can skip this stop', 'Esta mudança pode pular esta parada']];
      const labels = here ? LABELS : [STOPS[at].name];
      const detail = line.querySelector('.stop');
      detail.innerHTML = (here ? `<div class="sr"><dt>${both(['Stop', 'Parada'])}</dt><dd>${both(STOPS[at].name)}</dd></div>` : '') + shown.map((text, i) => `<div${i === 3 ? ' class="out"' : ''}><dt>${both(labels[i])}</dt><dd>${both(text)}</dd></div>`).join('');
      const to = place(at);
      if (moved && M && from !== at) M()?.animate(train, { transform: [place(from), to] }, { duration: 0.24 + 0.08 * Math.abs(at - from), ease: EASE });
      train.style.transform = to;
      if (moved) enter(detail);
      from = at;
    };
    // Three problems that reached people. Each has one first stop where it could have been noticed.
    const PROBLEMS = [
      { stop: 0, what: ['Nobody uses the online booking. The customers prefer to send a message.', 'Ninguém usa o agendamento on-line. Os clientes preferem mandar mensagem.'], why: ['One conversation before the first screen would have shown it.', 'Uma conversa antes da primeira tela teria mostrado isso.'] },
      { stop: 1, what: ['A taken time only turns red. Some people see no difference.', 'O horário ocupado só fica vermelho. Algumas pessoas não veem diferença.'], why: ['On the drawing, a word next to the color costs nothing.', 'No desenho, pôr uma palavra ao lado da cor não custa nada.'] },
      { stop: 4, what: ['It works on the team’s computer. The published link opens blank.', 'Funciona no computador do time. O link publicado abre em branco.'], why: ['Someone has to open the published page.', 'Alguém precisa abrir a página publicada.'] }
    ];
    const quiz = line.querySelector('.quiz');
    const ask = quiz.querySelector('.ask-what');
    const reply = quiz.querySelector('.reply');
    const start = quiz.querySelector('button');
    let problem = -1;
    let solved = false;
    const pose = () => {
      solved = false;
      reply.innerHTML = '';
      ask.innerHTML = both([`${problem + 1} of 3. ${PROBLEMS[problem].what[0]} <strong>Which was the first stop where someone could notice?</strong>`, `${problem + 1} de 3. ${PROBLEMS[problem].what[1]} <strong>Qual era a primeira parada em que dava para perceber?</strong>`]);
      start.hidden = true;
      enter(ask);
    };
    start.addEventListener('click', () => {
      if (size !== 'risky') sizes[2].click();
      quiz.querySelector('.win').hidden = true;
      problem = problem === 2 ? 0 : problem + 1;
      pose();
      buttons[0].focus();
    });
    const answer = (i) => {
      if (problem < 0 || solved) return;
      const { stop, why } = PROBLEMS[problem];
      solved = i === stop;
      reply.innerHTML = both(solved ? [`Yes, ${STOPS[stop].name[0]}. ${why[0]}`, `Isso, ${STOPS[stop].name[1]}. ${why[1]}`] : i > stop ? ['It could be noticed there, but there is an earlier stop.', 'Ali já dava, mas existe uma parada antes.'] : ['Too early. There is nothing to see there yet.', 'Cedo demais. Ali ainda não há o que ver.']);
      enter(reply);
      if (!solved) return;
      start.hidden = false;
      start.innerHTML = both(problem < 2 ? ['Next problem', 'Próximo problema'] : ['Play again', 'Jogar de novo']);
      if (problem === 2) window.finish?.('deciding', line);
    };
    buttons.forEach((b, i) => b.addEventListener('click', () => {
      // During the challenge only the answer is announced.
      line.querySelector('.stop').setAttribute('aria-live', problem < 0 || solved ? 'polite' : 'off');
      at = i;
      draw();
      answer(i);
    }));
    sizes.forEach((b) => b.addEventListener('click', () => {
      size = b.dataset.size;
      press(sizes, b);
      at = STOPS.findIndex((s) => s.sizes.includes(size));
      draw();
    }));
    new ResizeObserver(() => { train.style.transform = place(at); }).observe(stops);
    draw(false);
  }

  /* Figure 2. Requirements and their proof. What the reader types stays in the page. */
  const table = document.getElementById('table');
  if (table) {
    const rows = [
      [['Of many requests for the same time, only one wins', 'De vários pedidos para o mesmo horário, só um consegue'], ['A test sends them all at once', 'Um teste envia todos ao mesmo tempo']],
      [['An owner never sees another shop’s bookings', 'Um dono nunca vê os horários de outra barbearia'], ['A test signs in as one and tries the other', 'Um teste entra como um e tenta o outro']],
      [['A customer books using only the keyboard', 'Um cliente agenda só com o teclado'], null, ['Half a proof: the test picks the day by keyboard and clicks the rest', 'Meia prova: o teste escolhe o dia pelo teclado e clica no resto']],
      [['It also runs on a Mac', 'Também funciona no Mac'], null]
    ];
    const WISH = ['No proof yet: a wish', 'Ainda sem prova: um desejo'];
    const form = table.querySelector('form');
    const [must, proof] = table.querySelectorAll('input');
    const copy = table.querySelector('.copy-table');
    const LABEL = ['Copy the table', 'Copiar a tabela'];
    const error = table.querySelector('.error');
    const add = form.querySelector('button');
    const said = table.querySelector('.told');
    let editing = -1;
    const mark = () => {
      add.innerHTML = both(editing < 0 ? ['Add', 'Adicionar'] : ['Save proof', 'Salvar prova']);
      table.querySelectorAll('.rows li').forEach((li, i) => li.classList.toggle('editing', i === editing));
    };
    const wrong = (field) => {
      if (field) error.innerHTML = both(field === must ? ['Write what must be true.', 'Escreva o que precisa ser verdade.'] : ['Write what proves it.', 'Escreva o que prova.']);
      error.hidden = !field;
      for (const one of [must, proof]) if (one === field) one.setAttribute('aria-invalid', 'true'); else one.removeAttribute('aria-invalid');
      field?.focus();
    };
    proof.addEventListener('input', () => wrong());
    must.addEventListener('input', () => { wrong(); if (!must.value && editing >= 0) { editing = -1; mark(); } });
    const fill = (el, pair) => (pair[0] === pair[1] ? el.append(pair[0]) : el.insertAdjacentHTML('beforeend', both(pair)));
    const draw = (fresh = -1) => {
      table.querySelector('.rows').replaceChildren(...rows.map(([what, how, half], i) => {
        const li = document.createElement('li');
        li.className = how ? '' : 'wish';
        fill(li.appendChild(Object.assign(document.createElement('b'), { id: `must-${i}` })), what);
        // Typed text goes in as text, never as HTML.
        const cell = li.appendChild(document.createElement('span'));
        if (how) fill(cell, how);
        else {
          cell.innerHTML = `<span>${both(half ?? WISH)}</span><button type="button" id="give-${i}" aria-labelledby="give-${i} must-${i}">${both(half ? ['Finish it', 'Completar'] : ['Give it a proof', 'Dar uma prova'])}</button>`;
          cell.querySelector('button').addEventListener('click', () => { editing = i; must.value = now(what); wrong(); mark(); proof.focus(); });
        }
        return li;
      }));
      if (fresh >= 0) enter(table.querySelectorAll('.rows li')[fresh]);
      const good = rows.filter(([, how]) => how).length;
      const bar = table.querySelector('.meter i');
      const width = `${(good / rows.length) * 100}%`;
      if (fresh >= 0) M()?.animate(bar, { width: [bar.style.width, width] }, { duration: 0.32, ease: EASE });
      bar.style.width = width;
      table.querySelector('.count').innerHTML = both([`${good} of ${rows.length} can be proven`, `${good} de ${rows.length} podem ser provados`]);
    };
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const what = must.value.trim();
      const how = proof.value.trim();
      if (!what) return wrong(must);
      if (!how && editing >= 0) return wrong(proof);
      const old = rows[editing];
      const row = [old && now(old[0]) === what ? old[0] : [what, what], how ? [how, how] : null];
      if (old) rows[editing] = row; else { editing = rows.length; rows.push(row); }
      must.value = proof.value = '';
      draw(editing);
      editing = -1;
      mark();
      if (rows.every(([, proven]) => proven)) window.finish?.('proof', table);
      else table.querySelector('.win').hidden = true;
      must.focus();
    });
    copy.innerHTML = both(LABEL);
    copy.addEventListener('click', async () => {
      const cell = (text) => text.replaceAll('|', '\\|');
      const text = [`| ${now(['Must be true', 'Precisa ser verdade'])} | ${now(['Proof', 'Prova'])} |`, '|---|---|', ...rows.map(([what, how]) => `| ${cell(now(what))} | ${cell(how ? now(how) : '')} |`)].join('\n');
      try { await navigator.clipboard.writeText(text); copy.innerHTML = both(['Copied', 'Copiada']); said.innerHTML = both(['Table copied', 'Tabela copiada']); }
      catch { copy.innerHTML = said.innerHTML = both(['Your browser did not allow it', 'O navegador não permitiu']); }
      setTimeout(() => { copy.innerHTML = both(LABEL); said.textContent = ''; }, 1800);
    });
    draw();
  }

  /* Figure 3. The drawing of the form is hidden from real screen readers: the list on the side is the content. */
  const heard = document.getElementById('heard');
  if (heard) {
    // [part of the drawing, said by the careless form, what is wrong, said by the fixed form]
    const PARTS = [
      ['.x', ['button', 'botão'], ['Which button? The × is only a drawing.', 'Qual botão? O × é só um desenho.'], ['Close, button', 'Fechar, botão']],
      ['.name-field', ['edit text', 'editar texto'], ['The word “Name” is near the field, but not linked to it.', 'A palavra “Nome” está perto do campo, mas não ligada a ele.'], ['Name, edit text, required', 'Nome, editar texto, obrigatório']],
      ['.taken', ['2 PM, button', '14:00, botão'], ['It is taken, but only the color says so.', 'Está ocupado, mas só a cor diz isso.'], ['2 PM, taken, button, unavailable', '14:00, ocupado, botão, indisponível'], ['Tab still reaches it, so the person knows why it can’t be chosen.', 'O Tab ainda chega aqui, então a pessoa sabe por que não pode escolher.']],
      ['.free', ['3 PM, button', '15:00, botão'], ['It is free. It sounds just like the taken one.', 'Está livre. Soa igual ao ocupado.'], ['3 PM, free, button', '15:00, livre, botão']],
      ['.go', ['(Tab does not stop here)', '(o Tab não para aqui)'], ['It looks like a button, but Tab skips it. With only the keyboard, you can’t confirm.', 'Parece um botão, mas o Tab pula. Só com o teclado, não dá para confirmar.'], ['Confirm, button', 'Confirmar, botão']]
    ];
    const form = heard.querySelector('.form');
    const list = heard.querySelector('ol');
    const next = heard.querySelector('.next-part');
    const use = heard.querySelector('.use');
    const hide = heard.querySelector('.hide');
    let [named, chosen, over] = [false, false, false];
    const speak = heard.querySelector('.speak');
    const modes = [...heard.querySelectorAll('[data-mode]')];
    let fixed = false;
    let step = 0;
    const cover = Object.assign(document.createElement('div'), { className: 'cover', hidden: true });
    cover.innerHTML = both(['The screen is off. Can you still book?', 'A tela está apagada. Você ainda consegue agendar?']);
    form.append(cover);
    const label = () => {
      next.innerHTML = both(step < PARTS.length ? ['Next Tab stop', 'Próxima parada do Tab'] : ['Start over', 'Recomeçar']);
      const silent = !fixed && step === PARTS.length;
      speak.disabled = step === 0 || silent || over;
      use.disabled = step === 0 || silent || over;
      speak.innerHTML = both(silent ? ['Nothing to hear', 'Nada a ouvir'] : ['Hear it', 'Ouvir']);
    };
    const line = ([, bad, why, good, note]) => {
      const item = document.createElement('li');
      item.className = fixed ? '' : 'stuck';
      item.innerHTML = both(fixed ? good : bad) + (fixed && !note ? '' : `<small>${both(fixed ? note : why)}</small>`);
      return item;
    };
    const redraw = () => {
      named = chosen = over = false;
      heard.querySelector('.win').hidden = true;
      list.replaceChildren(...PARTS.slice(0, step).map(line));
      if (!step) form.querySelectorAll('.on').forEach((el) => el.classList.remove('on'));
      form.querySelector('.taken span').innerHTML = both(fixed ? ['2 PM, taken', '14:00, ocupado'] : ['2 PM', '14:00']);
      form.querySelector('.free span').innerHTML = both(fixed ? ['3 PM, free', '15:00, livre'] : ['3 PM', '15:00']);
      form.querySelector('.free').classList.remove('chosen');
      form.querySelector('.name-field i').textContent = '';
      window.speechSynthesis?.cancel();
      label();
    };
    next.addEventListener('click', () => {
      if (step === PARTS.length) { step = 0; return redraw(); }
      const part = PARTS[step++];
      form.querySelectorAll('.on').forEach((el) => el.classList.remove('on'));
      form.querySelector(part[0]).classList.add('on');
      const item = line(part);
      list.append(item);
      enter(item);
      label();
    });
    // Using what was just announced. The careless form answers with silence, or with nothing useful.
    use.addEventListener('click', () => {
      const place = step - 1;
      let text;
      if (place === 0) text = fixed ? ['The form closed. Start over to try again.', 'O formulário fechou. Recomece para tentar de novo.'] : ['The form disappeared. That button closed it, and nothing said so.', 'O formulário sumiu. Aquele botão fechava, e nada avisou.'];
      if (place === 1) { named = true; form.querySelector('.name-field i').textContent = 'Ana'; text = fixed ? ['Ana, typed in Name', 'Ana, escrito em Nome'] : ['Ana, typed. In which field?', 'Ana, escrito. Em qual campo?']; }
      if (place === 2) text = fixed ? ['Unavailable. Choose another time.', 'Indisponível. Escolha outro horário.'] : ['(nothing happens, and nothing says why)', '(nada acontece, e nada diz por quê)'];
      if (place === 3) { chosen = true; form.querySelector('.free').classList.add('chosen'); text = fixed ? ['3 PM, selected', '15:00, selecionado'] : ['(it was chosen, but nothing says so)', '(foi escolhido, mas nada avisa)']; }
      if (place === 4) text = named && chosen ? ['Booked for 3 PM, Ana.', 'Agendado para as 15:00, Ana.'] : !named ? ['Name is missing. Start over and fill it in.', 'Falta o nome. Recomece e preencha.'] : ['No time selected. Start over and choose one.', 'Nenhum horário selecionado. Recomece e escolha um.'];
      const item = document.createElement('li');
      item.className = 'did';
      item.innerHTML = both(text);
      list.append(item);
      enter(item);
      if (place === 0) step = PARTS.length;
      if (place === 4 && named && chosen) window.finish?.('inclusion', heard);
      over = place === 0 || (place === 4 && named && chosen);
      if (over) next.focus({ preventScroll: true });
      label();
    });
    modes.forEach((b) => b.addEventListener('click', () => { fixed = b.dataset.mode === 'fixed'; step = 0; press(modes, b); redraw(); }));
    hide.addEventListener('click', () => {
      const off = cover.hidden;
      cover.hidden = !off;
      hide.setAttribute('aria-pressed', off);
      heard.querySelector('.told').innerHTML = off ? cover.innerHTML : '';
      if (off) M()?.animate(cover, { opacity: [0, 1] }, { duration: 0.32 });
    });
    speak.hidden = !('speechSynthesis' in window);
    speak.addEventListener('click', () => {
      const [, bad, , good] = PARTS[step - 1];
      speechSynthesis.cancel();
      speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(now(fixed ? good : bad)), { lang: pt() ? 'pt-BR' : 'en-US' }));
    });
    redraw();
  }

  /* What is below the screen comes in once, when it is reached. */
  if (M()) for (const el of document.querySelectorAll('.figure, .stripes a > div')) {
    if (el.getBoundingClientRect().top > innerHeight) M()?.inView(el, () => { M()?.animate(el, { transform: ['translateY(32px)', 'none'] }, { duration: 0.48, ease: EASE }); }, { amount: 0.1 });
  }
}
