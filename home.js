/* The watch: it comes apart as the page moves, and its parts are replaced while the hands go on. */
{
  const root = document.documentElement;
  const pt = () => root.lang === 'pt-BR';
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => less.matches || root.dataset.motion === 'less';
  const watch = document.getElementById('watch');
  const scene = document.getElementById('open');
  const slider = document.getElementById('apart');
  const still = document.getElementById('still');
  const said = document.getElementById('ticking');
  const swaps = [...document.querySelectorAll('.swap')];
  const layers = swaps.map((_, i) => watch.querySelector(`.layer[data-part="${i}"]`));
  const [hour, minute, second] = ['hour', 'minute', 'second'].map((name) => [...watch.querySelectorAll(`.${name}`)]);
  const tags = watch.querySelector('.tags');
  tags.innerHTML = swaps.map((_, i) => `<b>${i + 1}</b>`).join('');
  let paused = false;
  let ticks = 0;
  let turns = 0; // full turns of the second hand, so it never runs backwards

  /* The dial shows the time where the visitor is. */
  let before = -1;
  const point = (hand, deg) => hand.forEach((one) => one.style.setProperty('--deg', deg));
  function tick() {
    if (paused) return;
    const now = new Date();
    const [h, m, s] = [now.getHours(), now.getMinutes(), now.getSeconds()];
    if (s < before) turns += 1;
    before = s;
    point(hour, (h % 12) * 30 + m / 2);
    point(minute, m * 6 + s / 10);
    point(second, turns * 360 + s * 6);
    second[0].hidden = calm();
    ticks += 1;
  }
  tick();
  ticks = 0;
  setInterval(tick, 1000);

  /* How far apart: the page decides until the visitor takes the handle. */
  let [open, wanted, chosen, frame] = [0, 0, false, 0];
  const smooth = (x) => x * x * (3 - 2 * x);
  function place() {
    const box = watch.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    layers.forEach((layer, i) => {
      const spot = layer.querySelector('em').getBoundingClientRect();
      const tag = tags.children[i];
      tag.style.transform = `translate(${Math.max(4, spot.left - box.left - 48)}px, ${spot.top - box.top - 16}px)`;
      tag.toggleAttribute('data-show', open > 0.55);
    });
  }
  function step() {
    open += (wanted - open) * (calm() ? 1 : 0.16);
    if (Math.abs(wanted - open) < 0.002) open = wanted;
    watch.style.setProperty('--open', open.toFixed(4));
    if (!chosen) { slider.value = Math.round(open * 100); sayApart(); }
    place();
    frame = open === wanted ? 0 : requestAnimationFrame(step);
  }
  const go = () => { if (wanted > 0) inside(); if (!frame) frame = requestAnimationFrame(step); };
  function follow() {
    if (chosen) return;
    const wide = innerWidth >= 1024;
    const { top } = scene.getBoundingClientRect();
    const start = wide ? 0 : document.querySelector('.bench').offsetTop - innerHeight * 0.4;
    const length = wide ? innerHeight * 0.72 : innerHeight * 0.4;
    wanted = calm() ? 1 : smooth(Math.min(1, Math.max(0, (-top + 64 - start) / length)));
    if (wanted !== open) go();
  }
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', () => { follow(); go(); });
  addEventListener('reading', () => { if (calm() && paused) { paused = false; watch.classList.remove('paused'); ticks = 0; tick(); report(); } follow(); go(); name(); });
  slider.addEventListener('input', () => { chosen = true; wanted = slider.value / 100; go(); name(); });

  /* The inside comes when the watch starts to open. The new parts come after the page is ready or, on a slow network or with data saving on, when one is chosen. */
  const fetched = new Map();
  function fetchPart(i, age = '.now') {
    const key = age + i;
    if (!fetched.has(key)) fetched.set(key, Promise.all([...layers[i].querySelectorAll(`${age} img[data-src]`)].map((img) => { img.srcset = img.dataset.srcset; img.src = img.dataset.src; return img.decode(); })).then(() => true, () => { fetched.delete(key); return false; }));
    return fetched.get(key);
  }
  const inside = () => [2, 3].forEach((i) => fetchPart(i, '.was'));
  const net = navigator.connection;
  const thrifty = net?.saveData || /2g|3g/.test(net?.effectiveType ?? '');
  if (!thrifty) addEventListener('load', () => (window.requestIdleCallback ?? setTimeout)(() => { inside(); swaps.forEach((_, i) => fetchPart(i)); }));

  /* Parts */
  const done = () => swaps.filter((one) => one.getAttribute('aria-pressed') === 'true').length;
  function report() {
    const n = done();
    if (!n) { said.textContent = pt() ? 'Escolha uma peça para trocar.' : 'Choose a part to replace.'; return; }
    const seconds = ticks.toLocaleString(root.lang);
    const kept = paused || calm() ? '' : pt() ? ` Os ponteiros andaram ${seconds} ${ticks === 1 ? 'segundo' : 'segundos'} sem parar.` : ` The hands ran for ${seconds} ${ticks === 1 ? 'second' : 'seconds'} and never stopped.`;
    said.textContent = n === swaps.length ? (pt() ? `Cinco de cinco. Relógio novo por dentro.${kept}` : `Five of five. A new watch inside.${kept}`) : (pt() ? `${n} de 5 ${n === 1 ? 'trocada' : 'trocadas'}.${kept}` : `${n} of 5 replaced.${kept}`);
  }
  function swap(i) {
    const now = swaps[i].getAttribute('aria-pressed') !== 'true';
    swaps[i].setAttribute('aria-pressed', now);
    fetchPart(i).then((ok) => layers[i].toggleAttribute('data-new', ok && swaps[i].getAttribute('aria-pressed') === 'true')); // without the new photo, the old part stays
    tags.children[i].toggleAttribute('data-new', now);
    if (open < 0.5) { chosen = true; wanted = 1; slider.value = 100; go(); }
    name();
    report();
  }
  const heat = (i, on) => { layers[i].toggleAttribute('data-hot', on); tags.children[i].toggleAttribute('data-hot', on); };
  swaps.forEach((button, i) => {
    button.disabled = false;
    button.addEventListener('click', () => swap(i));
    button.addEventListener('pointerenter', (event) => { fetchPart(i); if (event.pointerType === 'mouse') heat(i, true); });
    button.addEventListener('pointerleave', () => heat(i, false));
    layers[i].querySelector('.grip').addEventListener('click', () => swap(i));
    button.addEventListener('focus', () => fetchPart(i));
  });

  const ICONS = { pause: '<path d="M9 5v14M15 5v14"/>', play: '<path d="M7 4l13 8-13 8z"/>' };
  function sayApart() {
    const text = slider.value < 10 ? (pt() ? 'Montado' : 'Assembled') : slider.value > 90 ? (pt() ? 'Desmontado' : 'Taken apart') : `${slider.value}%`;
    if (slider.getAttribute('aria-valuetext') !== text) slider.setAttribute('aria-valuetext', text);
  }
  function name() {
    swaps.forEach((button) => { button.querySelector('.state').textContent = button.getAttribute('aria-pressed') === 'true' ? (pt() ? 'Nova' : 'New') : (pt() ? 'Trocar' : 'Replace'); });
    sayApart();
    still.hidden = calm();
    still.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paused ? ICONS.play : ICONS.pause}</svg>`;
    still.setAttribute('aria-label', paused ? (pt() ? 'Continuar a animação' : 'Play the animation') : (pt() ? 'Pausar a animação' : 'Pause the animation'));
  }
  still.addEventListener('click', () => {
    paused = !paused;
    watch.classList.toggle('paused', paused);
    if (!paused) { ticks = 0; tick(); }
    name();
    report();
  });
  new MutationObserver(() => { name(); report(); tick(); }).observe(root, { attributeFilter: ['lang'] });
  name();
  report();
  follow();
  go();
  /* Out of sight, it rests. */
  new IntersectionObserver(([{ isIntersecting }]) => { watch.classList.toggle('away', !isIntersecting); if (isIntersecting) place(); }).observe(watch);
}
