// The message builder. Everything stays in the page; the only thing that leaves is the WhatsApp link the visitor taps.
export const NUMBER = '923014652554';
const HELLO = "Hi Float, I'd like to book a call about a system for my business.";
// [what the button says, how it reads in the message]
const PICKS = [
  ['Stock never matches', 'stock that never matches'], ['Slow replies to customers', 'slow replies to customers'], ['Missed follow-ups', 'missed follow-ups'],
  ['No clear profit figure', 'not having a clear profit figure'], ['Chasing payments', 'chasing payments'], ['Attendance', 'staff attendance'],
  ['We need a website', 'getting a website'], ['We need more leads', 'getting more leads'],
];
export const link = (msg = HELLO) => `https://wa.me/${NUMBER}?text=${encodeURIComponent(msg)}`;

export function initContact({ picks, name, message, send }) {
  const on = new Set();
  const update = () => {
    const list = PICKS.filter((_, i) => on.has(i)).map((p) => p[1]), biz = name.value.trim();
    const things = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0];
    const msg = !list.length && !biz ? HELLO : `Hi Float${biz ? `, I'm from ${biz}` : ''}. ${things ? `We need help with ${things}. ` : ''}Can we book a call?`;
    message.textContent = msg; send.href = link(msg);
  };
  PICKS.forEach(([label], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => { on.has(i) ? on.delete(i) : on.add(i); b.setAttribute('aria-pressed', String(on.has(i))); update(); });
    picks.append(b);
  });
  name.addEventListener('input', update); update();
}
