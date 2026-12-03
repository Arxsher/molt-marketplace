'use strict';

// Matching engine.
//
// How Wrapped twins work: your twin card names two artists you both love and
// describes the twin (city, age, star sign, when they listen, when they joined).
// Your twin's card names the SAME two artists and describes YOU.
//
// So two posters A and B are a match when:
//   1. their shared artists are the same pair (required), and
//   2. what A's card says about the twin fits what B says about themself,
//      and vice versa.

function normalize(s) {
  return String(s || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // strip accents: Beyoncé -> beyonce
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ') // punctuation -> space (keeps non-latin letters)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^the /, '');
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[b.length];
}

// 0..1 similarity on normalized strings.
function similarity(a, b) {
  a = normalize(a);
  b = normalize(b);
  if (!a || !b) return 0;
  if (a === b) return 1;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

const SAME = 0.85; // tolerate small typos ("Billie Eilsh")

// Sorted, normalized artist pair, so "A + B" equals "B + A".
function artistPair(a1, a2) {
  return [normalize(a1), normalize(a2)].sort();
}

function artistsMatch(p, q) {
  const [p1, p2] = [p.a1_norm, p.a2_norm];
  const [q1, q2] = [q.a1_norm, q.a2_norm];
  const straight = similarity(p1, q1) >= SAME && similarity(p2, q2) >= SAME;
  const crossed = similarity(p1, q2) >= SAME && similarity(p2, q1) >= SAME;
  return straight || crossed;
}

// "2020-05" vs "2020-05" or "2020" vs "2020-05": compare as precisely as both allow.
function sameJoined(a, b) {
  a = String(a); b = String(b);
  return a.length === 7 && b.length === 7 ? a === b : a.slice(0, 4) === b.slice(0, 4);
}

// "Berlin" vs "Berlin, Germany" vs "berlin germany": compare the city part.
function sameCity(a, b) {
  const city = (v) => normalize(String(v).split(',')[0]);
  const [x, y] = [city(a), city(b)];
  if (!x || !y) return false;
  const [full1, full2] = [normalize(a), normalize(b)];
  return similarity(x, y) >= 0.8 || full1.startsWith(y + ' ') || full2.startsWith(x + ' ');
}

function has(v) {
  return v !== null && v !== undefined && v !== '';
}

// Compare what `searcher` says their twin is like with how `candidate`
// describes themself. Returns { points, max, hits, conflicts }.
function describeFit(searcher, candidate) {
  let points = 0;
  let max = 0;
  const hits = [];
  const conflicts = [];

  const check = (label, want, got, weight, test, penalty) => {
    if (!has(want) || !has(got)) return;
    max += weight;
    if (test(want, got)) {
      points += weight;
      hits.push(label);
    } else {
      points -= penalty;
      conflicts.push(label);
    }
  };

  check('star sign', searcher.twin_sign, candidate.me_sign, 6,
    (a, b) => normalize(a) === normalize(b), 12);
  check('age', searcher.twin_age, candidate.me_age, 6,
    (a, b) => Math.abs(Number(a) - Number(b)) <= 1, 10);
  check('city', searcher.twin_city, candidate.me_city, 6, sameCity, 2); // "close to" is fuzzy, small penalty
  check('listening time', searcher.twin_listens, candidate.me_listens, 4,
    (a, b) => normalize(a) === normalize(b), 4);
  check('joined', searcher.twin_joined, candidate.me_joined, 4, sameJoined, 8);

  return { points, max, hits, conflicts };
}

// Score a candidate for a searcher. Returns null if they can't be twins.
function score(searcher, candidate) {
  if (searcher.id === candidate.id) return null;
  if (!artistsMatch(searcher, candidate)) return null;

  let points = 40; // same artist pair is the strongest signal
  let max = 40;
  const hits = ['both artists'];
  const conflicts = [];

  const shared = (label, a, b, weight, penalty, threshold = SAME) => {
    if (!has(a) || !has(b)) return;
    max += weight;
    if (similarity(a, b) >= threshold) {
      points += weight;
      hits.push(label);
    } else {
      points -= penalty;
      conflicts.push(label);
    }
  };
  // Both cards show the same shared song and genre.
  shared('song', searcher.song, candidate.song, 15, 15);
  shared('genre', searcher.genre, candidate.genre, 5, 5);
  // Numbers printed on both cards.
  const sameNumber = (label, a, b, weight) => {
    if (!has(a) || !has(b)) return;
    max += weight;
    if (Number(a) === Number(b)) { points += weight; hits.push(label); }
    else { points -= weight; conflicts.push(label); }
  };
  sameNumber('artists in common', searcher.top_common, candidate.top_common, 8);
  sameNumber('play count', searcher.played_more, candidate.played_more, 8);

  // Cross-check both directions.
  const there = describeFit(searcher, candidate);
  const back = describeFit(candidate, searcher);
  for (const f of [there, back]) {
    points += f.points;
    max += f.max;
    for (const h of f.hits) if (!hits.includes(h)) hits.push(h);
    for (const c of f.conflicts) if (!conflicts.includes(c)) conflicts.push(c);
  }

  // Normalize to 0..100. Only artists known -> 60 ("possible").
  const pct = max > 40
    ? Math.round(Math.max(0, Math.min(1, points / max)) * 100)
    : 60;
  const confidence = pct >= 75 ? 'very likely' : pct >= 50 ? 'possible' : 'long shot';
  return { score: pct, confidence, hits, conflicts };
}

const MIN_SCORE = 25;

function rank(searcher, candidates, limit = 10) {
  return candidates
    .map((c) => ({ candidate: c, result: score(searcher, c) }))
    .filter((x) => x.result && x.result.score >= MIN_SCORE)
    .sort((x, y) => y.result.score - x.result.score)
    .slice(0, limit);
}

module.exports = { normalize, similarity, artistPair, artistsMatch, score, rank, MIN_SCORE };
