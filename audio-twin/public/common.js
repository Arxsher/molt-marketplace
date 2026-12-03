// Shared helpers + visual building blocks.
// Everything user-supplied is rendered with textContent, never innerHTML.

const APP_NAME = 'TwinRadar';
const THEMES = ['lime', 'pink', 'violet', 'orange', 'cyan'];
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const SIGN_GLYPH = { Aries: '♈', Taurus: '♉', Gemini: '♊', Cancer: '♋', Leo: '♌', Virgo: '♍', Libra: '♎', Scorpio: '♏', Sagittarius: '♐', Capricorn: '♑', Aquarius: '♒', Pisces: '♓' };
const LISTENS = ['Morning', 'Afternoon', 'Evening', 'Night'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Something went wrong (${res.status}).`);
  return data;
}

// el('div', {class: 'x', onclick: fn}, 'text', childNode, ...)
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c === undefined || c === null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

function hash(s) {
  let h = 0;
  for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}
function themeFor(id) { return THEMES[hash(id) % THEMES.length]; }

// Decorative background shapes. Colors come from the theme's --s1/--s2.
const SHAPES = [
  `<circle cx="92" cy="8" r="38" style="fill:var(--s1)"/>
   <circle cx="6" cy="96" r="22" fill="none" stroke-width="2.4" style="stroke:var(--s2)"/>
   <circle cx="6" cy="96" r="15" fill="none" stroke-width="2.4" style="stroke:var(--s2)"/>
   <circle cx="6" cy="96" r="8" style="fill:var(--s2)"/>`,
  `<circle cx="50" cy="128" r="58" style="fill:var(--s1)"/>
   <path d="M88 10 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" style="fill:var(--s2)"/>
   <circle cx="10" cy="16" r="7" style="fill:var(--s2)"/>`,
  `<g fill="none" stroke-width="3" style="stroke:var(--s1)">
     <circle cx="100" cy="0" r="16"/><circle cx="100" cy="0" r="26"/><circle cx="100" cy="0" r="36"/><circle cx="100" cy="0" r="46"/></g>
   <rect x="-10" y="82" width="70" height="12" rx="6" transform="rotate(-18 25 88)" style="fill:var(--s2)"/>`,
  `<path d="M-5 70 Q 25 50 50 70 T 105 70 V105 H-5z" style="fill:var(--s1)"/>
   <circle cx="84" cy="18" r="13" style="fill:var(--s2)"/>
   <circle cx="84" cy="18" r="21" fill="none" stroke-width="2" style="stroke:var(--s2)"/>`,
  `<rect x="58" y="-14" width="70" height="70" rx="35" transform="rotate(25 93 21)" style="fill:var(--s1)"/>
   <path d="M4 80 l5 11 11 5 -11 5 -5 11 -5 -11 -11 -5 11 -5z" style="fill:var(--s2)"/>`,
];
function shapes(seed = 0) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'shapes');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = SHAPES[seed % SHAPES.length]; // static markup only
  return svg;
}

// Ambient glowing background on every page.
document.addEventListener('DOMContentLoaded', () => {
  document.body.prepend(el('div', { class: 'ambient', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')));
});

function fmtJoined(v) {
  if (!v) return null;
  const [y, m] = String(v).split('-');
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
}

// Description -> [label, value] pairs.
function descRows(d) {
  return [
    ['Close to', d.city],
    ['Age', d.age],
    ['Star sign', d.sign && `${SIGN_GLYPH[d.sign] || ''} ${d.sign}`.trim()],
    ['Usually listens', d.listens],
    ['Joined', fmtJoined(d.joined)],
  ].filter(([, v]) => v !== null && v !== undefined && v !== '');
}

function kv(d, emptyText = 'No other details given.') {
  const rows = descRows(d);
  if (!rows.length) return el('p', { class: 'small', style: 'opacity:.7;margin:8px 0 0' }, emptyText);
  return el('dl', { class: 'kv' }, rows.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v))));
}

function songLine(p) {
  if (!p.song) return null;
  return p.song_artist ? `“${p.song}” by ${p.song_artist}` : `“${p.song}”`;
}

// The shareable "missing" card, in the poster's own color theme.
function wcard(p, { compact = false } = {}) {
  const t = p.twin || {};
  const pills = [
    t.city && `📍 ${t.city}`,
    t.age && `${t.age} y/o`,
    t.sign && `${SIGN_GLYPH[t.sign] || ''} ${t.sign}`,
    t.listens && `🎧 ${t.listens}`,
    t.joined && `since ${fmtJoined(t.joined)}`,
    !compact && p.genre && `#${p.genre}`,
    !compact && p.top_common && `${p.top_common} top artists in common`,
  ].filter(Boolean);
  const card = el('div', { class: `wcard t-${themeFor(p.publicId)}${compact ? ' compact' : ''}` },
    el('span', { class: 'kicker' }, 'audio twin wanted'),
    el('div', { class: 'm' }, 'MISSING'),
    el('div', { class: 'mt' }, 'my audio twin'),
    el('div', { class: 'seen' }, 'last seen between'),
    el('div', { class: 'art' }, p.artist1),
    el('div', { class: 'arrow' }, '→'),
    el('div', { class: 'art' }, p.artist2),
    el('div', { class: 'facts' }, pills.map((x) => el('span', {}, x))),
    el('div', { class: 'foot' }, el('b', {}, 'Is this you?'), el('small', {}, `${APP_NAME}\n/t/${p.publicId}`)),
  );
  card.prepend(shapes(hash(p.publicId) >> 3));
  return card;
}

async function copy(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    if (btn) { const t = btn.textContent; btn.textContent = 'Copied ✓'; setTimeout(() => (btn.textContent = t), 1500); }
  } catch {
    prompt('Copy this link:', text);
  }
}

function shareUrl(publicId) { return `${location.origin}/t/${publicId}`; }

function countUp(node, to, ms = 1100) {
  const start = performance.now();
  const tick = (now) => {
    const k = Math.min(1, (now - start) / ms);
    node.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString();
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

async function loadStats() {
  try {
    const s = await api('/api/stats');
    document.querySelectorAll('[data-stat]').forEach((n) => countUp(n, s[n.dataset.stat]));
  } catch { /* stats are decoration */ }
}

function confetti() {
  const box = el('div', { class: 'confetti', 'aria-hidden': 'true' });
  const colors = ['#c8ff2e', '#ff4da6', '#6c4bff', '#ff6a1f', '#3fe3ee', '#fff3dc'];
  for (let i = 0; i < 90; i++) {
    box.append(el('i', { style: `left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-duration:${1.8 + Math.random() * 1.8}s;animation-delay:${Math.random() * .5}s;rotate:${Math.random() * 180}deg` }));
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 4500);
}

const LOGO_SVG = '<svg viewBox="0 0 34 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="#ff4da6"/><circle cx="23" cy="11" r="10" fill="#6c4bff" style="mix-blend-mode:screen"/></svg>';
