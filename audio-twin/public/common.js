// Shared helpers. Everything user-supplied is rendered with textContent, never innerHTML.

const APP_NAME = 'TwinRadar';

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

// Render a description ({city, age, sign, listens, joined}) as a <dl>.
function facts(d, extra = []) {
  const rows = [
    ['Close to', d.city],
    ['Age', d.age],
    ['Star sign', d.sign],
    ['Usually listens', d.listens],
    ['Joined', d.joined],
    ...extra,
  ].filter(([, v]) => v !== null && v !== undefined && v !== '');
  if (!rows.length) return el('p', { class: 'muted small' }, 'No other details given.');
  return el('dl', { class: 'facts' }, rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
}

function songLine(p) {
  if (!p.song) return null;
  return p.song_artist ? `“${p.song}” by ${p.song_artist}` : `“${p.song}”`;
}

// The paper "missing" poster used on the public page, the wall and the dashboard.
function posterNode(p, { compact = false } = {}) {
  const extra = [];
  if (!compact && p.genre) extra.push(['Into', p.genre]);
  const song = songLine(p);
  if (!compact && song) extra.push(['Played', song]);
  return el('div', { class: 'poster' },
    el('p', { class: 'missing' }, 'MISSING'),
    el('p', { class: 'sub' }, 'my audio twin'),
    el('p', { class: 'small' }, 'Last seen listening to'),
    el('p', { class: 'artists' }, `${p.artist1} + ${p.artist2}`),
    facts(p.twin, extra),
  );
}

async function copy(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    if (btn) { const t = btn.textContent; btn.textContent = 'Copied!'; setTimeout(() => (btn.textContent = t), 1500); }
  } catch {
    prompt('Copy this link:', text);
  }
}

function shareUrl(publicId) {
  return `${location.origin}/t/${publicId}`;
}

async function loadStats() {
  try {
    const s = await api('/api/stats');
    document.querySelectorAll('[data-stat]').forEach((n) => (n.textContent = s[n.dataset.stat].toLocaleString()));
  } catch { /* stats are decoration */ }
}
