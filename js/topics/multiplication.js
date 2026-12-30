/* Topic: multiplication table, grade 3.
   To add a topic, copy this file, change what's inside, and add a <script> line in index.html.
   README.md lists what a topic must provide. */
(function (P) {
  'use strict';

  // Expressions always read left to right, even inside a Hebrew sentence.
  const ex = s => '<bdi class="ex" dir="ltr">' + s + '</bdi>';
  const HARD = { 1: 1, 2: 1.1, 10: 1.1, 5: 1.6, 3: 2.3, 4: 2.7, 9: 3.4, 6: 3.6, 7: 4.2, 8: 4.3 };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const idOf = (a, b) => Math.min(a, b) + 'x' + Math.max(a, b);   // 7×8 and 8×7 are one fact

  const items = [];
  for (const a of range(1, 10)) for (const b of range(a, 10)) {
    const lo = Math.min(HARD[a], HARD[b]), hi = Math.max(HARD[a], HARD[b]);
    items.push({ id: idOf(a, b), a, b, difficulty: Math.min(5, lo + (hi - 1) * 0.15) });
  }

  function shuffle(a, rng) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function ask(item, mode, rng) {
    rng = rng || Math.random;
    const [a, b] = rng() < 0.5 ? [item.a, item.b] : [item.b, item.a];
    const q = { item, mode, a, b, answer: a * b };
    if (mode === 'missing') {
      q.answer = b;
      q.parts = [a, '×', '?', '=', a * b];
    } else q.parts = [a, '×', b, '=', '?'];
    if (mode === 'choice') {
      // Wrong options are real mistakes: one row too many or too few
      const near = shuffle([(a + 1) * b, (a - 1) * b, a * (b + 1), a * (b - 1)], rng);
      const more = [a + b, a * b + 1, a * b + 2, a * b + 10, a * b + 3];
      const opts = [a * b];
      for (const n of near.concat(more)) if (n > 0 && !opts.includes(n) && opts.length < 4) opts.push(n);
      q.choices = shuffle(opts, rng);
    }
    return q;
  }

  /* What probably happened. key is counted for the parent page. */
  const slips = {
    row: 'קבוצה אחת יותר מדי או פחות מדי',
    add: 'חיבור במקום כפל',
    near: 'טעות קטנה בספירה (הפרש של 1 או 2)'
  };
  function diagnose(q, given) {
    if (q.mode === 'missing') return { key: '', html: '' };
    const { a, b } = q, d = given - a * b;
    if (given === a + b) return { key: 'add', html: given + ' זה ' + ex(a + ' + ' + b) + '. כאן צריך לכפול.' };
    for (const [m, n] of [[a, b], [b, a]]) {
      if (d === n) return { key: 'row', html: given + ' זה ' + ex((m + 1) + ' × ' + n) + ', קבוצה אחת יותר מדי.' };
      if (d === -n) return { key: 'row', html: given + ' זה ' + ex((m - 1) + ' × ' + n) + ', חסרה קבוצה אחת.' };
    }
    if (Math.abs(d) <= 2) return { key: 'near', html: given + ' זה ממש קרוב.' };
    return { key: '', html: '' };
  }

  /* The drawn explanation: rows of tiles, split into pieces that are easy to know.
     r = rows, c = tiles in a row. */
  function plan(a, b) {
    const f = [1, 10, 5, 2, 9, 4, 3, 6, 7, 8].find(n => n === a || n === b);
    const o = f === a ? b : a;
    if (f === 1) return { r: 1, c: o, parts: [{ rows: 1, label: '1 × ' + o }], title: 'שורה אחת של ' + o, sum: '1 × ' + o + ' = ' + o };
    if (f === 10 || f === 5) return {
      r: o, c: f, count: true, parts: [{ rows: o }],
      title: o === 1 ? 'שורה אחת של ' + f : o + ' שורות של ' + f + ', סופרים בקפיצות של ' + f,
      sum: o + ' × ' + f + ' = ' + o * f
    };
    if (f === 9) return {
      r: 10, c: o, minus: true, title: '10 שורות של ' + o + ' הן ' + 10 * o + '. מורידים שורה אחת.',
      parts: [{ rows: 9 }, { rows: 1, off: true, label: '− ' + o }],
      sum: 10 * o + ' − ' + o + ' = ' + 9 * o
    };
    const [x, y] = { 2: [1, 1], 3: [2, 1], 4: [2, 2], 6: [5, 1], 7: [5, 2], 8: [5, 3] }[f];
    return {
      r: f, c: o, parts: [{ rows: x, label: x + ' × ' + o + ' = ' + x * o }, { rows: y, label: y + ' × ' + o + ' = ' + y * o }],
      title: f === 2 ? 'שתי שורות של ' + o + ', כלומר ' + o + ' ועוד ' + o
        : f === 4 ? '4 שורות הן פעמיים 2 שורות'
        : f + ' שורות הן ' + (x === 1 ? 'שורה אחת' : x + ' שורות') + ' ועוד ' + (y === 1 ? 'שורה אחת' : y + ' שורות'),
      sum: x * o + ' + ' + y * o + ' = ' + f * o
    };
  }

  function explain(a, b) {
    const p = plan(a, b); let row = 0;
    const flip = p.minus ? p.c !== b : p.r !== a;
    const drawing = p.parts.map((part, k) => {
      let rows = '';
      for (let i = 0; i < part.rows; i++, row++) {
        rows += '<div class="xrow" style="--d:' + (row * 90 + k * 350) + 'ms">' +
          '<i></i>'.repeat(p.c) + (p.count ? '<b>' + (row + 1) * p.c + '</b>' : '') + '</div>';
      }
      return '<div class="xpart p' + k + (part.off ? ' off' : '') + '"><div class="xtiles">' + rows + '</div>' +
        (part.label ? '<div class="xlabel" style="--d:' + (row * 90 + k * 350) + 'ms">' + part.label + '</div>' : '') + '</div>';
    }).join('');
    const alt = 'ציור של ' + (p.minus ? 9 : p.r) + ' שורות, בכל שורה ' + p.c + ' אבנים';
    return '<p class="xtitle">' + p.title + '</p>' +
      (flip ? '<p class="xflip">' + ex(a + ' × ' + b) + ' שווה בדיוק ל־' + ex(b + ' × ' + a) + '</p>' : '') +
      '<div class="xdraw" dir="ltr" role="img" aria-label="' + alt + '">' + drawing + '</div>' +
      '<p class="xsum">' + ex(p.sum) + '</p>';
  }

  P.topics = P.topics || [];
  P.topics.push({
    id: 'g3-multiplication',
    grade: "כיתה ג'",
    title: 'לוח הכפל',
    items, ask, diagnose, slips,
    explain: q => explain(q.a, q.b),
    name: id => id.replace('x', ' × '),
    solved: id => { const [a, b] = id.split('x'); return a + ' × ' + b + ' = ' + a * b; },
    // The mosaic: 10 by 10, one cell per exercise
    board: { cell: (r, c) => idOf(r + 1, c + 1), value: (r, c) => (r + 1) * (c + 1), question: (r, c) => ({ a: r + 1, b: c + 1 }) },
    // How the parent page groups results
    groups: range(1, 10).map(n => ({ id: String(n), title: 'כפולות של ' + n, items: range(1, 10).map(m => idOf(n, m)) })),
    tips: {
      1: 'כפול 1 נשאר אותו מספר. אפשר לבדוק יחד: כמה אצבעות יש ביד אחת?',
      2: 'כפול 2 הוא אותו מספר פעמיים. כדאי לשחק ב״כפול ממה שאני אומר״.',
      3: 'חשבו פעמיים, ואז הוסיפו עוד פעם אחת: 3 שורות הן 2 שורות ועוד שורה.',
      4: 'הכפילו ב־2, ואז שוב ב־2. למשל 7, אחר כך 14, אחר כך 28.',
      5: 'ספרו בקול בקפיצות של 5, למשל לפי הדקות בשעון מחוגים.',
      6: 'התחילו מ־5 קבוצות, שכבר קלות יותר, והוסיפו עוד קבוצה.',
      7: 'התחילו מ־5 קבוצות והוסיפו עוד 2 קבוצות.',
      8: 'הכפילו ב־2 שלוש פעמים, או התחילו מ־5 קבוצות והוסיפו עוד 3.',
      9: 'חשבו 10 קבוצות והורידו קבוצה אחת.',
      10: 'ספרו בקול בעשרות, למשל עם מטבעות של 10 שקלים.'
    }
  });
})(globalThis.Psifas = globalThis.Psifas || {});
