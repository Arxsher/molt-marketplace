'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
const express = require('express');
const { open } = require('./db');
const { normalize, artistPair, artistsMatch, rank, score } = require('./matching');

const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra',
  'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const LISTENS = ['Morning', 'Afternoon', 'Evening', 'Night'];

// ---------- helpers ----------

const id = (bytes) => crypto.randomBytes(bytes).toString('base64url');

function str(v, max) {
  if (v === undefined || v === null) return null;
  const s = String(v).replace(/\s+/g, ' ').trim();
  return s ? s.slice(0, max) : null;
}
function int(v, min, max) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
function month(v) {
  const s = str(v, 7);
  if (!s || !/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(s)) return null;
  const y = Number(s.slice(0, 4));
  return y >= 2006 && y <= new Date().getFullYear() ? s : null;
}
function oneOf(v, list) {
  const s = str(v, 40);
  if (!s) return null;
  return list.find((x) => x.toLowerCase() === s.toLowerCase()) || null;
}

function validate(body) {
  const p = {
    artist1: str(body.artist1, 80),
    artist2: str(body.artist2, 80),
    genre: str(body.genre, 60),
    song: str(body.song, 120),
    song_artist: str(body.song_artist, 80),
    top_common: int(body.top_common, 0, 500),
    played_more: int(body.played_more, 0, 100000),

    me_city: str(body.me_city, 80),
    me_age: int(body.me_age, 13, 120),
    me_sign: oneOf(body.me_sign, SIGNS),
    me_listens: oneOf(body.me_listens, LISTENS),
    me_joined: month(body.me_joined),

    twin_city: str(body.twin_city, 80),
    twin_age: int(body.twin_age, 13, 120),
    twin_sign: oneOf(body.twin_sign, SIGNS),
    twin_listens: oneOf(body.twin_listens, LISTENS),
    twin_joined: month(body.twin_joined),

    contact: str(body.contact, 120),
    note: str(body.note, 280),
    on_wall: body.on_wall ? 1 : 0,
    ref_public_id: str(body.ref, 20),
  };
  const errors = [];
  if (!p.artist1 || !p.artist2) errors.push('Both artists (From and To) are required.');
  else if (normalize(p.artist1) === normalize(p.artist2)) errors.push('The two artists must be different.');
  if (!body.over16) errors.push('You must be 16 or older.');
  return { p, errors };
}

// Tiny in-memory rate limiter (per IP, per bucket).
function limiter(max, windowMs) {
  const hits = new Map();
  setInterval(() => hits.clear(), windowMs).unref();
  return (req, res, next) => {
    const n = (hits.get(req.ip) || 0) + 1;
    hits.set(req.ip, n);
    if (n > max) return res.status(429).json({ error: 'Slow down a little and try again later.' });
    next();
  };
}

// What anyone may see about a poster: the twin description, never contact/note.
function publicView(p) {
  return {
    publicId: p.public_id,
    artist1: p.artist1,
    artist2: p.artist2,
    genre: p.genre,
    song: p.song,
    song_artist: p.song_artist,
    top_common: p.top_common,
    played_more: p.played_more,
    twin: {
      city: p.twin_city, age: p.twin_age, sign: p.twin_sign,
      listens: p.twin_listens, joined: p.twin_joined,
    },
    created_at: p.created_at,
  };
}

// What a possible twin may see: also how the person describes themself,
// so you can tell whether their card describes you.
function candidateView(p) {
  return {
    ...publicView(p),
    me: {
      city: p.me_city, age: p.me_age, sign: p.me_sign,
      listens: p.me_listens, joined: p.me_joined,
    },
  };
}

// ---------- app ----------

function createApp({ dbFile = process.env.DB_FILE || path.join(__dirname, 'data', 'twins.db') } = {}) {
  const db = open(dbFile);
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'no-referrer'); // keep private /me/ links out of Referer headers
    next();
  });

  const q = {
    insert: db.prepare(`INSERT INTO posters (
      public_id, token, artist1, artist2, a1_norm, a2_norm, genre, song, song_artist,
      top_common, played_more, me_city, me_age, me_sign, me_listens, me_joined,
      twin_city, twin_age, twin_sign, twin_listens, twin_joined,
      contact, note, on_wall, ref_public_id)
      VALUES (:public_id, :token, :artist1, :artist2, :a1_norm, :a2_norm, :genre, :song, :song_artist,
      :top_common, :played_more, :me_city, :me_age, :me_sign, :me_listens, :me_joined,
      :twin_city, :twin_age, :twin_sign, :twin_listens, :twin_joined,
      :contact, :note, :on_wall, :ref_public_id)`),
    byToken: db.prepare('SELECT * FROM posters WHERE token = ?'),
    byPublic: db.prepare('SELECT * FROM posters WHERE public_id = ?'),
    byId: db.prepare('SELECT * FROM posters WHERE id = ?'),
    // Candidates share at least one (normalized) artist; fuzzy check happens in JS.
    candidates: db.prepare(`SELECT * FROM posters
      WHERE id != :id AND (a1_norm IN (:x, :y) OR a2_norm IN (:x, :y))
      LIMIT 2000`),
    touch: db.prepare("UPDATE posters SET last_seen_at = datetime('now') WHERE id = ?"),
    del: db.prepare('DELETE FROM posters WHERE id = ?'),
    claim: db.prepare('INSERT OR IGNORE INTO claims (claimer_id, target_id) VALUES (?, ?)'),
    unclaim: db.prepare('DELETE FROM claims WHERE claimer_id = ? AND target_id = ?'),
    myClaims: db.prepare('SELECT target_id FROM claims WHERE claimer_id = ?'),
    claimsOnMe: db.prepare('SELECT claimer_id FROM claims WHERE target_id = ?'),
    referrals: db.prepare('SELECT COUNT(*) AS n FROM posters WHERE ref_public_id = ?'),
    count: db.prepare('SELECT COUNT(*) AS n FROM posters'),
    mutual: db.prepare(`SELECT COUNT(*) AS n FROM claims a
      JOIN claims b ON a.claimer_id = b.target_id AND a.target_id = b.claimer_id
      WHERE a.claimer_id < a.target_id`),
    wall: db.prepare(`SELECT * FROM posters WHERE on_wall = 1
      AND (:q = '' OR a1_norm LIKE :like OR a2_norm LIKE :like)
      ORDER BY id DESC LIMIT 30 OFFSET :offset`),
  };

  function matchesFor(me) {
    const [x, y] = [me.a1_norm, me.a2_norm];
    const pool = q.candidates.all({ id: me.id, x, y });
    const sameArtists = pool.filter((c) => artistsMatch(me, c)).length;
    const ranked = rank(me, pool);
    const mine = new Set(q.myClaims.all(me.id).map((r) => r.target_id));
    const onMe = new Set(q.claimsOnMe.all(me.id).map((r) => r.claimer_id));

    // Anyone who already said "that's me" about you always shows up, even if
    // they didn't make the top of the ranking.
    const seen = new Set(ranked.map((r) => r.candidate.id));
    for (const cid of [...onMe, ...mine]) {
      if (seen.has(cid)) continue;
      const c = q.byId.get(cid);
      if (!c) continue;
      seen.add(cid);
      ranked.push({ candidate: c, result: score(me, c) || { score: 0, confidence: 'long shot', hits: [], conflicts: [] } });
    }

    const list = ranked.map(({ candidate: c, result }) => {
      const youClaimed = mine.has(c.id);
      const theyClaimed = onMe.has(c.id);
      const mutual = youClaimed && theyClaimed;
      return {
        ...candidateView(c),
        ...result,
        youClaimed,
        theyClaimed,
        mutual,
        // The whole point: contact is revealed only once you BOTH said "that's me".
        contact: mutual ? c.contact : undefined,
        note: mutual ? c.note : undefined,
      };
    }).sort((a, b) => (b.mutual - a.mutual) || (b.theyClaimed - a.theyClaimed) || (b.score - a.score));
    return { list, sameArtists };
  }

  function owner(req, res) {
    const me = q.byToken.get(String(req.params.token || ''));
    if (!me) res.status(404).json({ error: 'This private link does not exist (or the poster was deleted).' });
    return me;
  }

  // ---- API ----

  app.get('/api/stats', (req, res) => {
    res.json({ searching: q.count.get().n, found: q.mutual.get().n });
  });

  app.post('/api/posters', limiter(10, 60 * 60 * 1000), (req, res) => {
    const { p, errors } = validate(req.body || {});
    if (errors.length) return res.status(400).json({ error: errors.join(' ') });
    if (p.ref_public_id && !q.byPublic.get(p.ref_public_id)) p.ref_public_id = null;

    const [a1_norm, a2_norm] = artistPair(p.artist1, p.artist2);
    const row = { ...p, a1_norm, a2_norm, public_id: id(6), token: id(24) };
    q.insert.run(row);
    const me = q.byToken.get(row.token);
    res.status(201).json({ token: me.token, publicId: me.public_id, matches: matchesFor(me).list.length });
  });

  app.get('/api/me/:token', (req, res) => {
    const me = owner(req, res);
    if (!me) return;
    q.touch.run(me.id);
    const { list, sameArtists } = matchesFor(me);
    res.json({
      poster: { ...candidateView(me), contact: me.contact, note: me.note, on_wall: !!me.on_wall },
      referrals: q.referrals.get(me.public_id).n,
      searched: q.count.get().n - 1,
      sameArtists,
      matches: list,
    });
  });

  app.post('/api/me/:token/claim/:publicId', limiter(120, 60 * 60 * 1000), (req, res) => {
    const me = owner(req, res);
    if (!me) return;
    const them = q.byPublic.get(req.params.publicId);
    if (!them || them.id === me.id) return res.status(404).json({ error: 'Poster not found.' });
    // You can only claim someone who could actually be your twin.
    const ok = score(me, them) || q.claimsOnMe.all(me.id).some((r) => r.claimer_id === them.id);
    if (!ok) return res.status(400).json({ error: 'Your cards do not share the same artists.' });
    q.claim.run(me.id, them.id);
    res.json({ ok: true });
  });

  app.delete('/api/me/:token/claim/:publicId', (req, res) => {
    const me = owner(req, res);
    if (!me) return;
    const them = q.byPublic.get(req.params.publicId);
    if (them) q.unclaim.run(me.id, them.id);
    res.json({ ok: true });
  });

  app.delete('/api/me/:token', (req, res) => {
    const me = owner(req, res);
    if (!me) return;
    q.del.run(me.id);
    res.json({ ok: true });
  });

  app.get('/api/posters/:publicId', (req, res) => {
    const p = q.byPublic.get(req.params.publicId);
    if (!p) return res.status(404).json({ error: 'Poster not found.' });
    res.json(publicView(p));
  });

  app.get('/api/wall', (req, res) => {
    const term = normalize(req.query.q || '');
    const page = int(req.query.page, 0, 1000) || 0;
    const rows = q.wall.all({ q: term, like: `%${term}%`, offset: page * 30 });
    res.json({ posters: rows.map(publicView), page });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  // ---- pages ----
  const pub = path.join(__dirname, 'public');
  const page = (file) => (req, res) => res.sendFile(path.join(pub, file));
  app.get('/', page('index.html'));
  app.get('/new', page('new.html'));
  app.get('/me/:token', page('me.html'));
  app.get('/t/:publicId', page('poster.html'));
  app.get('/wall', page('wall.html'));
  app.use(express.static(pub, { index: false }));

  return { app, db };
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createApp().app.listen(port, () => console.log(`TwinRadar running on http://localhost:${port}`));
}

module.exports = { createApp, SIGNS, LISTENS };
