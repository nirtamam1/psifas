/* Adaptive engine. Knows nothing about multiplication: it only sees a topic's
   items ({ id, difficulty 1..5 }) and the child's answers.

   Every item sits in a box 0..5:
     0-1  new or shaky    -> multiple choice
     2-3  getting there   -> child types the answer
     4-5  solid           -> also "missing number" questions; needs a second day to get here
   A tile in the mosaic is fully coloured from box 3.                                   */
(function (P) {
  'use strict';

  const FULL = 3;        // box from which a tile is coloured
  const RETRY_GAP = 3;   // a missed question returns after this many others
  const KEEP = 6;        // recent answers kept per item

  const newState = () => ({ level: 2, total: 0, items: {}, slips: {} });
  const newRound = () => ({ n: 0, ok: 0, recent: [], retry: [], wrongRun: 0, painted: [], missed: [] });
  const st = (S, id) => S.items[id] || { box: 0, r: [], day: '', up: '' };

  function today(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function weighted(list, weight, rng) {
    const w = list.map(weight), sum = w.reduce((a, b) => a + b, 0);
    let x = rng() * sum;
    for (let i = 0; i < list.length; i++) { x -= w[i]; if (x <= 0) return list[i]; }
    return list[list.length - 1];
  }

  const NEED = [1, 1.3, 1.2, 0.35, 0.15, 0.08];

  function pick(topic, S, R, rng) {
    rng = rng || Math.random;
    const last = R.recent[R.recent.length - 1];

    // 1. a missed question that is due to come back
    const due = R.retry.findIndex(q => q.at <= R.n && q.id !== last);
    if (due >= 0) {
      const id = R.retry.splice(due, 1)[0].id;
      return topic.items.find(i => i.id === id);
    }
    const waiting = R.retry.map(q => q.id);
    const pool = topic.items.filter(i => !R.recent.slice(-4).includes(i.id) && !waiting.includes(i.id));

    // 2. two misses in a row -> something the child can succeed at
    if (R.wrongRun >= 2) {
      const known = pool.filter(i => st(S, i.id).box >= FULL);
      const easy = known.length ? known : pool.slice().sort((a, b) => a.difficulty - b.difficulty).slice(0, 8);
      return easy[Math.floor(rng() * easy.length)];
    }

    // 3. otherwise: near the child's level, favouring what isn't solid yet
    const now = today();
    return weighted(pool, i => {
      const s = st(S, i.id), gap = i.difficulty - S.level;
      const near = Math.exp(gap > 0 ? -2.4 * gap : 0.7 * gap);
      const stale = s.box >= FULL && s.day !== now ? 2.5 : 1;
      return near * NEED[s.box] * stale + 0.001;
    }, rng);
  }

  function mode(S, item, rng) {
    const b = st(S, item.id).box;
    if (b < 2) return 'choice';
    if (b >= 4 && (rng || Math.random)() < 0.5) return 'missing';
    return 'type';
  }

  /* Returns { painted: true } when this answer finished colouring a tile. */
  function answer(topic, S, R, item, a) {
    const s = S.items[item.id] || (S.items[item.id] = st(S, item.id));
    const now = a.day || today();
    const fast = a.ms < (a.mode === 'choice' ? 4000 : 6000), slow = a.ms > 12000;
    const before = s.box, lastOk = !s.r.length || s.r[s.r.length - 1][0] === 1;
    const step = S.total < 15 ? 0.3 : 0.14;

    if (a.ok) {
      let b = s.box + (s.box === 0 && fast && lastOk ? 2 : 1);
      if (slow) b = Math.min(b, Math.max(FULL, s.box));
      if (b > FULL && s.up === now) b = s.box;          // solid = remembered on another day
      s.box = Math.min(5, b);
      if (s.box > before && s.box >= FULL) s.up = now;
      const tooEasy = item.difficulty < S.level - 1 ? 0.3 : 1;
      S.level += step * tooEasy * (fast ? 1 : slow ? 0 : 0.5);
      R.wrongRun = 0; R.ok++;
    } else {
      s.box = Math.max(0, s.box - 2);
      S.level -= step * 1.6;
      R.wrongRun++;
      R.retry.push({ id: item.id, at: R.n + 1 + RETRY_GAP });
      if (!R.missed.includes(item.id)) R.missed.push(item.id);
      if (a.slip) S.slips[a.slip] = (S.slips[a.slip] || 0) + 1;
    }
    S.level = Math.max(1, Math.min(5, S.level));
    S.total++;
    s.r.push([a.ok ? 1 : 0, Math.round(a.ms)]);
    if (s.r.length > KEEP) s.r.shift();
    s.day = now;
    R.n++; R.recent.push(item.id);

    const painted = before < FULL && s.box >= FULL;
    if (painted && !R.painted.includes(item.id)) R.painted.push(item.id);
    if (s.box < FULL) R.painted = R.painted.filter(id => id !== item.id);
    return { painted };
  }

  /* ---- reading the state, for the board and the parent page ---- */
  const median = a => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };

  function itemStatus(S, id) {
    const s = st(S, id);
    if (!s.r.length) return 'new';
    const wrong = s.r.filter(x => !x[0]).length;
    if (!s.r[s.r.length - 1][0] || (wrong >= 2 && s.box < FULL)) return 'hard';
    return s.box >= FULL ? 'good' : 'learning';
  }

  function groupStats(S, group) {
    let n = 0, ok = 0, seen = 0, good = 0; const ms = [];
    group.items.forEach(id => {
      const s = st(S, id);
      if (s.r.length) seen++;
      if (itemStatus(S, id) === 'good') good++;
      s.r.forEach(x => { n++; if (x[0]) { ok++; ms.push(x[1]); } });
    });
    const acc = n ? ok / n : 0;
    const status = n < 6 ? 'early' : acc >= 0.85 && good * 2 >= group.items.length ? 'strong' : acc < 0.75 ? 'weak' : 'middle';
    return { n, ok, seen, good, of: group.items.length, acc, sec: median(ms) / 1000, status };
  }

  P.engine = { FULL, newState, newRound, pick, mode, answer, box: (S, id) => st(S, id).box, recent: (S, id) => st(S, id).r, itemStatus, groupStats, today };
})(globalThis.Psifas = globalThis.Psifas || {});
