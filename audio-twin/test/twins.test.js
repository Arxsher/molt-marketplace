'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server');
const { normalize, artistPair, score } = require('../matching');

// Two people who are each other's twin.
const alex = {
  artist1: 'Tame Impala', artist2: 'Clairo', genre: 'indie pop', song: 'The Less I Know the Better', song_artist: 'Tame Impala', top_common: 14, played_more: 17,
  me_city: 'Berlin', me_age: 24, me_sign: 'Leo', me_listens: 'Night', me_joined: '2015-03',
  twin_city: 'Munich', twin_age: 27, twin_sign: 'Aries', twin_listens: 'Morning', twin_joined: '2018',
  contact: '@alex', note: 'hi twin', on_wall: true, over16: true,
};
const sam = {
  artist1: 'clairo', artist2: 'Tame  Impala!', genre: 'Indie Pop', song: 'the less i know the better', song_artist: 'Tame Impala', top_common: 14, played_more: 17,
  me_city: 'Munich', me_age: 27, me_sign: 'Aries', me_listens: 'Morning', me_joined: '2018-11',
  twin_city: 'Berlin', twin_age: 25, twin_sign: 'Leo', twin_listens: 'Night', twin_joined: '2015-03',
  contact: '@sam', on_wall: false, over16: true,
};
const decoy = { // same artists, contradicting details
  artist1: 'Tame Impala', artist2: 'Clairo', song: 'Bags', song_artist: 'Clairo', top_common: 3,
  me_city: 'Lisbon', me_age: 45, me_sign: 'Pisces', me_joined: '2009-01',
  twin_city: 'Oslo', twin_age: 19, twin_sign: 'Virgo', twin_joined: '2022-06',
  contact: '@decoy', over16: true,
};

const row = (p, id) => {
  const [a1_norm, a2_norm] = artistPair(p.artist1, p.artist2);
  return { ...p, id, a1_norm, a2_norm };
};

test('normalize ignores case, accents, punctuation and "the"', () => {
  assert.equal(normalize('  The Weeknd '), 'weeknd');
  assert.equal(normalize('Beyoncé'), 'beyonce');
  assert.equal(normalize('Tyler, The Creator'), 'tyler the creator');
});

test('real twins score high, decoys low, different artists never match', () => {
  const a = row(alex, 1), s = row(sam, 2), d = row(decoy, 3);
  const twin = score(a, s);
  assert.equal(twin.confidence, 'very likely');
  assert.ok(twin.score >= 75, `twin score ${twin.score}`);
  assert.ok(score(a, d).score < twin.score);
  assert.equal(score(a, d).confidence, 'long shot');
  assert.equal(score(a, row({ ...alex, artist2: 'Drake' }, 4)), null);
});

test('city: "Berlin" matches "Berlin, Germany", not "Munich"', () => {
  const a = row({ ...alex, me_city: 'Berlin, Germany' }, 1);
  const s = row({ ...sam, twin_city: 'berlin' }, 2);
  assert.ok(score(s, a).hits.includes('city'));
  assert.ok(score(s, row({ ...alex, me_city: 'Munich' }, 3)).conflicts.includes('city'));
});

test('tolerates a small typo in an artist name', () => {
  assert.ok(score(row(alex, 1), row({ ...sam, artist1: 'Clairoo' }, 2)));
});

async function withServer(fn) {
  const { app, db } = createApp({ dbFile: ':memory:' });
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body) => {
    const res = await fetch(base + path, {
      method, headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, body: await res.json() };
  };
  try { await fn(call); } finally { server.close(); db.close(); }
}

test('end to end: register, match, mutual confirm reveals contact', () => withServer(async (call) => {
  assert.equal((await call('POST', '/api/posters', { ...alex, over16: false })).status, 400);
  assert.equal((await call('POST', '/api/posters', { ...alex, artist2: '' })).status, 400);

  const a = (await call('POST', '/api/posters', alex)).body;
  assert.equal(a.matches, 0);

  // Sam arrives through Alex's share link.
  const s = (await call('POST', '/api/posters', { ...sam, ref: a.publicId })).body;
  assert.equal(s.matches, 1);
  await call('POST', '/api/posters', decoy);

  let me = (await call('GET', `/api/me/${s.token}`)).body;
  assert.equal(me.matches[0].publicId, a.publicId, 'Alex ranks first for Sam');
  assert.equal(me.matches[0].contact, undefined, 'contact hidden before confirmation');
  assert.equal(me.poster.contact, '@sam');

  // Alex sees Sam as a referral.
  assert.equal((await call('GET', `/api/me/${a.token}`)).body.referrals, 1);

  // Sam says "that's me"; still hidden until Alex confirms.
  await call('POST', `/api/me/${s.token}/claim/${a.publicId}`);
  let alexView = (await call('GET', `/api/me/${a.token}`)).body;
  const samForAlex = alexView.matches.find((m) => m.publicId === s.publicId);
  assert.equal(samForAlex.theyClaimed, true);
  assert.equal(samForAlex.contact, undefined);

  await call('POST', `/api/me/${a.token}/claim/${s.publicId}`);
  alexView = (await call('GET', `/api/me/${a.token}`)).body;
  assert.equal(alexView.matches[0].mutual, true);
  assert.equal(alexView.matches[0].contact, '@sam');
  me = (await call('GET', `/api/me/${s.token}`)).body;
  assert.equal(me.matches[0].contact, '@alex');
  assert.equal(me.matches[0].note, 'hi twin');

  assert.deepEqual((await call('GET', '/api/stats')).body, { searching: 3, found: 1 });

  // Public endpoints never leak private fields.
  const pub = (await call('GET', `/api/posters/${a.publicId}`)).body;
  assert.equal(pub.contact, undefined);
  assert.equal(pub.me, undefined);
  assert.equal(pub.token, undefined);
  const wall = (await call('GET', '/api/wall?q=clairo')).body;
  assert.equal(wall.posters.length, 1, 'only Alex opted in to the wall');
  assert.equal(JSON.stringify(wall).includes('@alex'), false);

  // Can't claim someone with different artists.
  const other = (await call('POST', '/api/posters', { ...alex, artist1: 'Drake', artist2: 'SZA' })).body;
  assert.equal((await call('POST', `/api/me/${a.token}/claim/${other.publicId}`)).status, 400);

  // Delete removes the poster and its claims.
  await call('DELETE', `/api/me/${s.token}`);
  assert.equal((await call('GET', `/api/me/${s.token}`)).status, 404);
  assert.equal((await call('GET', '/api/stats')).body.found, 0);
}));
