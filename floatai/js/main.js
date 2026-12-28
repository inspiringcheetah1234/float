// Float AI: entry point. One smooth scroll and one clock drive everything on the page.
import Lenis from '../vendor/lenis.mjs';
import { clamp, ramp, window4 } from './util.js';
import { createDay } from './day.js';
import { createFooter } from './footer.js';
import { initContact, link } from './contact.js';

const $ = (s) => document.querySelector(s), root = document.documentElement;
document.querySelectorAll('[data-wa]').forEach((a) => { a.href = link(); a.target = '_blank'; a.rel = 'noopener'; });
initContact({ picks: $('#picks'), name: $('#biz'), message: $('#message'), send: $('#send') });
$('#year').textContent = new Date().getFullYear();

const head = $('#head'), inked = [...document.querySelectorAll('.how li')].reverse().concat([...document.querySelectorAll('main > [data-ink], footer')]);   // topmost first: the bands overlap
let lastY = scrollY, under = null;
const setInk = () => {
  // Past the pinned sections the header steps aside on the way down and returns on the way up
  const y = scrollY, end = $('#support').getBoundingClientRect().top < 76;
  if (!end) head.classList.remove('away'); else if (Math.abs(y - lastY) > 4) head.classList.toggle('away', y > lastY);
  if (Math.abs(y - lastY) > 4) lastY = y;
  for (const s of inked) { const r = s.getBoundingClientRect(); if (r.top <= 38 && r.bottom > 38) { if (s !== under) { under = s; head.dataset.ink = s.dataset.ink; head.style.backgroundColor = s.matches('.story, .day') ? '' : getComputedStyle(s).backgroundColor; } return; } }
};

if (root.classList.contains('motion')) start().catch((err) => { console.warn('[float] falling back to the plain page', err); root.classList.remove('motion', 'tiled'); });
else { addEventListener('scroll', setInk, { passive: true }); setInk(); }

async function start() {
  const small = matchMedia('(max-width: 820px)').matches;
  // The cards in the scene are drawn with the page's typeface, so it has to be there first
  await Promise.race([Promise.all([450, 600, 750].map((w) => document.fonts.load(`${w} 40px Montserrat`))), new Promise((r) => setTimeout(r, 2500))]);
  const { createScene } = await import('./scene.js');
  const stage = $('#stage'), story = $('#top'), dayEl = $('#day'), foot = $('.foot');
  const scene = createScene({ canvas: $('#scene'), stage, small });
  const day = createDay({ section: dayEl, sky: $('#sky'), clock: $('#clock'), feed: $('#feed'), sun: $('#sun'), moon: $('#moon') });
  root.classList.add('tiled');
  const footer = createFooter({ box: $('#foot-word'), canvas: $('#foot-canvas'), paths: [...document.querySelectorAll('#lockup path')].map((p) => p.getAttribute('d')), small });

  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, autoRaf: false });
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const to = document.getElementById(a.getAttribute('href').slice(1)); if (!to) return;
    e.preventDefault(); const far = Math.abs(to.getBoundingClientRect().top) / innerHeight;
    lenis.scrollTo(to.id === 'top' ? 0 : to, { duration: clamp(0.8 + far * 0.25, 1, 2.6), easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
    try { history.replaceState(null, '', a.getAttribute('href')); } catch { /* some embedded previews refuse this */ }
  }));

  const el = { hero: $('#hero'), mess: $('#say-mess'), gather: $('#say-gather'), layers: [...document.querySelectorAll('.layer')], note: $('#scene-note'), word: $('#stage-word'), wrap: $('#layers') };
  const show = (n, o, y = 0) => { n.style.opacity = o.toFixed(3); n.style.transform = y ? `translateY(${y.toFixed(1)}px)` : ''; };
  const beat = (n, v, a, b, c, d) => { const o = window4(v, a, b, c, d); show(n, o, v < (b + c) / 2 ? (1 - o) * 46 : (o - 1) * 46); return o; };

  const SPLIT = 0.535;            // share of the pinned scroll spent on mess -> mark; the rest opens the layers
  let box = {}, cur = 0, last = performance.now(), intro = 0, seek = null;
  const measure = () => {
    const y = scrollY, vh = stage.offsetHeight, top = (n) => n.getBoundingClientRect().top + y;
    box = { story: [top(story), story.offsetHeight - vh], day: [top(dayEl), dayEl.offsetHeight - vh], foot: top(foot), vh };
    cur = clamp((y - box.story[0]) / box.story[1]);
  };
  let rw = innerWidth, timer = 0;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (small && innerWidth === rw) return; rw = innerWidth; scene.resize(); day.measure(); footer.build(); measure(); }, 120); });
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { scene.pointer.tx = (e.clientX / innerWidth) * 2 - 1; scene.pointer.ty = 1 - (e.clientY / innerHeight) * 2; }, { passive: true });
  measure();

  function frame(now, y) {
    const dt = Math.min(0.1, (now - last) / 1000), t = now / 1000; last = now;
    // 1. Story
    if (y < box.story[0] + box.story[1] + box.vh) {
      intro = Math.min(1.6, intro + dt / 2.1);
      const to = clamp((y - box.story[0]) / box.story[1]); cur += (to - cur) * (seek === null ? 1 - Math.pow(0.86, dt * 60) : 1);
      const p = ramp(cur, 0, SPLIT), q = ramp(cur, SPLIT, 1);
      const w = scene.render({ p, q, t, dt, intro });
      const heroOut = ramp(p, 0.03, 0.13);
      show(el.hero, 1 - heroOut, -heroOut * 70); el.hero.style.visibility = heroOut >= 1 ? 'hidden' : 'visible';
      const c1 = beat(el.mess, p, 0.15, 0.2, 0.33, 0.38), c2 = beat(el.gather, p, 0.4, 0.45, 0.58, 0.64); stage.style.setProperty('--caption', Math.max(c1, c2 * 0.8).toFixed(3));
      beat(el.layers[0], q, 0.11, 0.16, 0.31, 0.35); beat(el.layers[1], q, 0.36, 0.41, 0.55, 0.59); beat(el.layers[2], q, 0.6, 0.65, 0.79, 0.83); beat(el.layers[3], q, 0.85, 0.91, 1.5, 2);
      const open = ramp(q, 0.05, 0.13); el.note.style.opacity = open; el.wrap.style.setProperty('--open', open);
      el.word.style.opacity = w.show; el.word.style.width = `${w.w}px`; el.word.style.transform = `translate(${w.x + (1 - w.show) * -w.w * 0.05}px, ${w.y}px)`;
    }
    // 2. Day
    if (y > box.day[0] - box.vh && y < box.day[0] + box.day[1] + box.vh) day.tick(clamp((y - box.day[0]) / box.day[1]));
    // 3. Sign-off
    if (y > box.foot - box.vh * 0.75) footer.tick(t); else if (y < box.foot - box.vh * 1.2) footer.reset();
    setInk();
  }
  const loop = (now) => { if (seek === null) { lenis.raf(now); frame(now, lenis.scroll ?? scrollY); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  document.fonts.ready.then(measure); addEventListener('load', measure);

  // For checking exact moments: __float.seek(0.4) draws that point of the story and holds; seek(null) resumes.
  window.__float = { lenis, scene, box: () => box, seek(v, at = 1.6) { seek = v; if (v === null) { last = performance.now(); return; } intro = at; const y = box.story[0] + v * box.story[1]; scrollTo(0, y); last = performance.now() - 16; frame(performance.now(), y); } };
}
