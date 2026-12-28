/* What makes the notes feel alive: strings that answer to the touch, guesses, and three small challenges. */
{
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'less';
  const M = () => (calm() ? null : window.Motion);
  const both = ([en, pt]) => `<span lang="en">${en}</span><span lang="pt-BR">${pt}</span>`;

  /* Strings. The pointer pulls them and lets go; they rest when nothing happens. */
  const strings = [...document.querySelectorAll('.string')].map((box) => {
    const lines = [...box.querySelectorAll('path')];
    const beads = [...box.querySelectorAll('i')];
    const area = box.closest('a, .sheet, .figure') ?? box;
    let [pull, speed, at, held, frame, last] = [0, 0, 0.5, false, 0, 0];
    // One hump under the finger, that opens into a wave on the way back.
    const shape = (x) => (x < at ? Math.sin((x / at) * Math.PI / 2) : Math.sin(((1 - x) / (1 - at)) * Math.PI / 2));
    const draw = () => {
      const { width, height } = box.getBoundingClientRect();
      const upright = 'upright' in box.dataset;
      const [long, middle] = upright ? [height, width / 2] : [width, height / 2];
      const d = Array.from({ length: 41 }, (_, i) => {
        const along = ((i / 40) * long).toFixed(1);
        const across = (middle + pull * shape(i / 40)).toFixed(2);
        return `${i ? 'L' : 'M'}${upright ? `${across} ${along}` : `${along} ${across}`}`;
      }).join('');
      lines.forEach((line) => line.setAttribute('d', d));
      beads.forEach((bead) => { const x = Number(bead.style.getPropertyValue('--x')); bead.style.transform = `translateY(${(pull * shape(x)).toFixed(2)}px)`; });
    };
    const step = (time) => {
      const dt = Math.min((time - last) / 1000, 0.032) || 0.016;
      last = time;
      if (!held) { speed += (-900 * pull - 5 * speed) * dt; pull += speed * dt; }
      if (!held && Math.abs(pull) < 0.15 && Math.abs(speed) < 4) { pull = speed = frame = 0; draw(); return; }
      draw();
      frame = requestAnimationFrame(step);
    };
    const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };
    const pluck = (force = 36, x = 0.5) => { if (calm()) return; at = Math.min(0.94, Math.max(0.06, x)); held = false; pull = force; speed = 0; wake(); };
    draw();
    new ResizeObserver(draw).observe(box);
    if (!calm() && !('upright' in box.dataset)) {
      let before = null;
      const reach = Number(box.dataset.reach ?? 44);
      area.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        const { left, top, width, height } = box.getBoundingClientRect();
        const off = event.clientY - top - height / 2;
        const crossed = before !== null && Math.sign(before) !== Math.sign(off);
        if (held || crossed) {
          held = Math.abs(off) < reach;
          at = Math.min(0.94, Math.max(0.06, (event.clientX - left) / width));
          if (held) { pull = off; speed = 0; }
          wake();
        }
        before = off;
      });
      area.addEventListener('pointerleave', () => { before = null; if (held) { held = false; wake(); } });
      if (area.matches('a')) area.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') pluck(18, 0.4); });
      box.addEventListener('pointerdown', (event) => { const { left, width } = box.getBoundingClientRect(); pluck(reach * 0.8, (event.clientX - left) / width); });
    }
    return { box, pluck };
  });
  if (!calm()) setTimeout(() => strings.forEach(({ pluck }, i) => setTimeout(() => pluck(i ? 14 : 28, 0.3), i * 120)), 350);

  /* Challenges. What was finished stays in this browser only. */
  const KEYS = ['deciding', 'proof', 'inclusion'];
  const read = () => { try { return KEYS.filter((key) => (localStorage.getItem('notes-done') ?? '').split(',').includes(key)); } catch { return []; } };
  let done = read();
  const trios = [...document.querySelectorAll('.trio')];
  const show = () => {
    for (const trio of trios) {
      if (trio.closest('.sheet')) trio.hidden = !done.length;
      trio.querySelectorAll('b').forEach((part, i) => part.toggleAttribute('data-done', done.includes(KEYS[i])));
      trio.querySelector('p').innerHTML = both(done.length === 3
        ? ['Three of three. You walked the whole line.', 'Três de três. Você percorreu a linha inteira.']
        : done.length ? [`${done.length} of 3 challenges done`, `${done.length} de 3 desafios feitos`] : ['Each note has a challenge. Finish all three to complete the stripes.', 'Cada nota tem um desafio. Faça os três para completar as faixas.']);
      const again = trio.querySelector('button');
      if (again) again.hidden = !done.length;
    }
    document.querySelectorAll('[data-note]').forEach((el) => { el.querySelector('.check').hidden = !done.includes(el.dataset.note); });
  };
  trios.forEach((trio) => trio.querySelector('button')?.addEventListener('click', () => { done = []; try { localStorage.removeItem('notes-done'); } catch { /* private mode */ } show(); trio.hidden = false; const told = trio.querySelector('p'); told.tabIndex = -1; told.focus({ preventScroll: true }); }));
  show();
  window.addEventListener('pageshow', () => { done = read(); show(); });
  window.finish = (key, figure) => {
    if (!done.includes(key)) done.push(key);
    try { localStorage.setItem('notes-done', done.join(',')); } catch { /* private mode */ }
    show();
    const stripes = figure.querySelector('.win');
    stripes.hidden = false;
    if (M()) [...stripes.querySelectorAll('i')].forEach((stripe, i) => M().animate(stripe, { transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: 0.7, delay: i * 0.12, ease: [0.2, 0.8, 0.2, 1] }));
    strings.forEach(({ box, pluck }) => { const { top, bottom } = box.getBoundingClientRect(); if (bottom > 0 && top < innerHeight) pluck(36, 0.5); });
  };

  /* Guess first, then see. */
  for (const guess of document.querySelectorAll('.guess')) {
    const answer = Number(guess.dataset.answer);
    const other = Number(guess.dataset.other);
    const range = guess.querySelector('input');
    const number = guess.querySelector('.number');
    const button = guess.querySelector('button');
    const result = guess.querySelector('.result');
    const grids = [...guess.querySelectorAll('.dots')];
    grids.forEach((grid) => { grid.innerHTML = '<i></i>'.repeat(100); });
    const fill = (grid, amount, slow) => [...grid.children].forEach((dot, i) => { dot.style.transitionDelay = slow && !calm() ? `${i * 12}ms` : '0ms'; dot.toggleAttribute('data-on', i < amount); });
    let open = false;
    const move = () => { number.textContent = range.value; if (!open) fill(grids[0], Number(range.value)); };
    range.addEventListener('input', move);
    button.addEventListener('click', () => {
      open = true;
      const mine = Number(range.value);
      const gap = Math.abs(mine - answer);
      [...grids[0].children].forEach((dot, i) => dot.toggleAttribute('data-mine', i < mine));
      fill(grids[0], 0);
      requestAnimationFrame(() => { fill(grids[0], answer, true); fill(grids[1], other, true); });
      guess.classList.add('open');
      range.disabled = true;
      button.hidden = true;
      result.hidden = false;
      result.querySelector('.close').innerHTML = both(gap === 0 ? [`You said ${mine}. Exactly right.`, `Você disse ${mine}. Na mosca.`] : gap <= 3 ? [`You said ${mine}. Very close.`, `Você disse ${mine}. Quase na mosca.`] : [`You said ${mine}. The answer is ${gap} ${mine > answer ? 'lower' : 'higher'}.`, `Você disse ${mine}. São ${gap} a ${mine > answer ? 'menos' : 'mais'}.`]);
      if (mine > answer) result.querySelector('.close').insertAdjacentHTML('beforeend', ` <small>${both(['Your guess stays in red outline.', 'Seu palpite ficou no contorno vermelho.'])}</small>`);
      result.focus({ preventScroll: true });
    });
    move();
  }

  /* An amplifier: the same push, two teams. It moves for a few seconds after each touch and then rests. */
  const amp = document.getElementById('amp');
  if (amp) {
    const range = amp.querySelector('input');
    const [good, bad] = amp.querySelectorAll('path');
    let [time, stop, frame, last] = [0, 0, 0, 0];
    const wave = (rough) => {
      const push = Number(range.value) / 100;
      const turns = 3 + push * 9;
      let d = '';
      for (let i = 0; i <= 160; i++) {
        const x = i / 160;
        const edge = Math.min(1, x * 8, (1 - x) * 8);
        let y = Math.sin(x * turns * Math.PI * 2 - time * 3) * 12;
        if (rough) y += push * (Math.sin(x * 61 - time * 5) * 18 + Math.sin(x * 23 + time * 7) * 14 + Math.sin(x * 107 + time) * 8);
        d += `${i ? 'L' : 'M'}${(x * 1000).toFixed(1)} ${(50 + y * edge).toFixed(1)}`;
      }
      return d;
    };
    const draw = () => { good.setAttribute('d', wave(false)); bad.setAttribute('d', wave(true)); };
    const run = (now) => { time += Math.min((now - last) / 1000, 0.05); last = now; draw(); frame = now < stop ? requestAnimationFrame(run) : 0; };
    const wake = () => { draw(); if (calm()) return; stop = performance.now() + 3500; if (!frame) { last = performance.now(); frame = requestAnimationFrame(run); } };
    range.addEventListener('input', () => { wake(); amp.style.setProperty('--push', range.value); });
    draw();
    M()?.inView(amp, () => { wake(); }, { amount: 0.4 });
  }

  /* Twelve customers ask at once for a 45-minute haircut. The starts differ, but they all cross. One wins. */
  const race = document.getElementById('race');
  if (race) {
    const people = [...race.querySelectorAll('.runner')];
    const go = race.querySelector('.go-all');
    const chair = race.querySelector('.chair');
    const said = race.querySelector('.outcome');
    const lane = strings.find(({ box }) => race.contains(box));
    const HOURS = [['9:00', '9:00'], ['9:15', '9:15'], ['9:30', '9:30']];
    let [mine, running, rounds, hits] = [-1, false, 0, 0];
    const clear = () => { people.forEach((one) => one.classList.remove('won', 'lost')); chair.textContent = ''; };
    const pick = (i) => {
      if (running) return;
      clear();
      mine = i;
      people.forEach((one, n) => one.setAttribute('aria-pressed', n === i));
      go.disabled = false;
      said.innerHTML = both([`You are customer ${i + 1}, asking for ${HOURS[Math.floor(i / 4)][0]}.`, `Você é o cliente ${i + 1} e pede às ${HOURS[Math.floor(i / 4)][1]}.`]);
    };
    people.forEach((one, i) => one.addEventListener('click', () => pick(i)));
    go.addEventListener('click', async () => {
      if (running) return;
      running = true;
      clear();
      go.setAttribute('aria-disabled', 'true');
      const times = people.map(() => 620 + Math.random() * 520);
      const winner = times.indexOf(Math.min(...times));
      if (!calm()) {
        const end = chair.getBoundingClientRect();
        const gate = race.querySelector('.gate').getBoundingClientRect();
        await Promise.all(people.map((one, i) => {
          const dot = one.firstElementChild;
          const from = dot.getBoundingClientRect();
          const x = end.left + end.width / 2 - from.left - from.width / 2;
          const y = end.top + end.height / 2 - from.top - from.height / 2;
          const wall = gate.left + gate.width / 2 - from.right - 4;
          const frames = i === winner ? [{ transform: 'none' }, { transform: `translate(${x}px, ${y}px)` }] : [{ transform: 'none' }, { transform: `translate(${wall}px, ${y * 0.5}px)` }];
          return dot.animate(frames, { duration: times[i], easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' }).finished.then((ran) => {
            if (i === winner) { chair.textContent = i + 1; chair.animate([{ scale: 0.7 }, { scale: 1.12 }, { scale: 1 }], { duration: 360, easing: 'ease-out' }); one.classList.add('won'); ran.cancel(); return null; }
            lane?.pluck(28, 0.2 + Math.random() * 0.6);
            one.classList.add('lost');
            const back = dot.animate([frames[1], { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2, .9, .2, 1)' });
            ran.cancel();
            return back.finished;
          });
        }));
      } else { chair.textContent = winner + 1; people.forEach((one, i) => one.classList.add(i === winner ? 'won' : 'lost')); }
      rounds += 1;
      const hour = HOURS[Math.floor(winner / 4)];
      const got = winner === mine;
      if (got) hits += 1;
      said.innerHTML = both(got
        ? [`You got the chair at ${hour[0]}. The other 11 were told: time taken.`, `A cadeira é sua, às ${hour[1]}. Os outros 11 receberam: horário ocupado.`]
        : [`Customer ${winner + 1} got ${hour[0]}. You and 10 others were told: time taken.`, `O cliente ${winner + 1} conseguiu às ${hour[1]}. Você e mais 10 receberam: horário ocupado.`]);
      race.querySelector('.tally').innerHTML = both([`${rounds} ${rounds === 1 ? 'round' : 'rounds'}, ${hits} for you. Always one winner.`, `${rounds} ${rounds === 1 ? 'rodada' : 'rodadas'}, ${hits} para você. Sempre um só consegue.`]);
      go.innerHTML = both(['Send again', 'Enviar de novo']);
      go.removeAttribute('aria-disabled');
      running = false;
    });
  }

  /* The real sounds of MLConf, heard and drawn. Same notes, lengths and wave shapes as the app. */
  const sounds = document.getElementById('sounds');
  if (sounds) {
    const NOTES = [[[880, 0], [1320, 0.08]], [[660, 0]], [[196, 0], [196, 0.2]], [[196, 0], [147, 0.2]]];
    const DRAWN = [['Two high notes, going up', 'Duas notas agudas, subindo'], ['One high note', 'Uma nota aguda'], ['Two low notes, the same', 'Duas notas graves, iguais'], ['Two low notes, going down', 'Duas notas graves, descendo']];
    const tiles = [...sounds.querySelectorAll('.tile')];
    const test = sounds.querySelector('.test');
    const repeat = sounds.querySelector('.repeat');
    const said = sounds.querySelector('.outcome');
    const score = sounds.querySelector('.tally');
    let audio;
    let [secret, order, right, turn] = [-1, [], 0, 0];
    const play = (which, bars) => {
      audio ??= new AudioContext();
      for (const [pitch, delay] of NOTES[which]) {
        const low = which > 1;
        const note = audio.createOscillator();
        const volume = audio.createGain();
        const start = audio.currentTime + delay + 0.02;
        const end = start + (low ? 0.18 : 0.07);
        note.type = low ? 'square' : 'sine';
        note.frequency.value = pitch;
        volume.gain.setValueAtTime(low ? 0.08 : 0.2, start);
        volume.gain.exponentialRampToValueAtTime(0.001, end);
        note.connect(volume).connect(audio.destination);
        note.start(start);
        note.stop(end);
      }
      draw(which, bars);
      tiles.forEach((tile) => tile.classList.toggle('played', tile.contains(bars)));
      if (!calm()) [...bars.children].forEach((bar, i) => bar.animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.25 }, { opacity: 1, scale: 1 }], { duration: 320, delay: NOTES[which][i][1] * 1000, fill: 'backwards' }));
    };
    const draw = (which, bars) => { bars.innerHTML = NOTES[which].map(([pitch]) => `<i style="--y:${{ 1320: 1, 880: 0.75, 660: 0.6, 196: 0.35, 147: 0 }[pitch]};--w:${which > 1 ? 2.4 : 1}"></i>`).join(''); };
    tiles.forEach((tile, i) => draw(i, tile.querySelector('.bars')));
    const names = tiles.map((tile) => [...tile.querySelectorAll('.name span')].map((el) => el.textContent));
    const box = sounds.querySelector('.secret');
    const next = () => {
      // The next sound waits for a press, so it never plays over a screen reader.
      secret = -2;
      box.innerHTML = '';
      box.removeAttribute('aria-label');
      box.removeAttribute('role');
      score.innerHTML = both([`Sound ${turn + 1} of 4`, `Som ${turn + 1} de 4`]);
      repeat.innerHTML = both(['Play the sound', 'Tocar o som']);
      repeat.focus({ preventScroll: true });
    };
    test.addEventListener('click', () => {
      order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      [turn, right] = [0, 0];
      sounds.classList.add('testing');
      test.hidden = true;
      repeat.hidden = false;
      said.innerHTML = both(['Play the sound, then choose the answer.', 'Toque o som e escolha a resposta.']);
      next();
    });
    repeat.addEventListener('click', () => {
      secret = order[turn];
      play(secret, box);
      repeat.innerHTML = both(['Play it again', 'Tocar de novo']);
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', DRAWN[secret][document.documentElement.lang === 'pt-BR' ? 1 : 0]);
    });
    tiles.forEach((tile, i) => tile.addEventListener('click', () => {
      if (secret === -2) { said.innerHTML = both(['Play the sound first.', 'Toque o som primeiro.']); return; }
      if (secret < 0) { play(i, tile.querySelector('.bars')); said.innerHTML = both(DRAWN[i]); return; }
      const hit = i === secret;
      if (hit) right += 1;
      const was = secret;
      said.innerHTML = both(hit ? [`Yes: ${names[was][0]}.`, `Isso: ${names[was][1]}.`] : [`It was “${names[was][0]}”.`, `Era “${names[was][1]}”.`]);
      turn += 1;
      if (turn < 4) return next();
      secret = -1;
      sounds.classList.remove('testing');
      repeat.hidden = true;
      test.hidden = false;
      test.innerHTML = both(['Try again', 'Tentar de novo']);
      box.innerHTML = '';
      score.innerHTML = both([`${right} of 4.`, `${right} de 4.`]);
      test.focus({ preventScroll: true });
    }));
  }
}
