/* Screens: welcome, home, play, round end, parent page. */
(function (P) {
  'use strict';
  const E = P.engine, root = document.getElementById('app');
  let data = P.store.load();
  let topic, S;
  let play = null;               // the running round

  const $ = (s, el) => (el || root).querySelector(s);
  const $$ = (s, el) => [...(el || root).querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const ex = s => '<bdi class="ex" dir="ltr">' + s + '</bdi>';
  const save = () => P.store.save(data);
  const plural = (n, one, many) => n === 1 ? one : n + ' ' + many;

  function useTopic(id) {
    topic = P.topics.find(t => t.id === id) || P.topics[0];
    data.topic = topic.id;
    S = data.topics[topic.id] || (data.topics[topic.id] = E.newState());
  }
  const picture = () => P.pictures.find(p => p.id === data.child.picture) || P.pictures[0];

  function show(name, html) {
    document.body.dataset.screen = name;
    root.innerHTML = html;
    scrollTo(0, 0);
    const h = $('[data-focus]'); if (h) h.focus({ preventScroll: true });
  }

  /* ---------- mosaic ---------- */
  // small fixed differences between tiles, so it looks laid by hand
  const wobble = (r, c) => { const x = (r * 37 + c * 61 + r * c * 13) % 17; return 'rotate:' + (x - 8) / 5 + 'deg;filter:brightness(' + (0.94 + x / 140) + ')'; };

  function board(opts) {
    opts = opts || {};
    const pic = opts.picture || picture();
    let h = '';
    if (opts.labels) {
      h += '<span></span>';
      for (let c = 0; c < 10; c++) h += '<span class="num">' + (c + 1) + '</span>';
    }
    for (let r = 0; r < 10; r++) {
      if (opts.labels) h += '<span class="num">' + (r + 1) + '</span>';
      for (let c = 0; c < 10; c++) {
        const id = topic.board.cell(r, c), b = opts.full ? 5 : E.box(S, id);
        const cls = b >= E.FULL ? 'full' : b > 0 ? 'some' : 'none';
        const isNew = opts.fresh && opts.fresh.includes(id) ? ' fresh' : '';
        const css = '--c:' + P.colors[pic.rows[r][c]] + ';' + wobble(r, c);
        h += opts.tap
          ? '<button class="tile ' + cls + '" style="' + css + '" data-r="' + r + '" data-c="' + c + '" aria-label="' + (r + 1) + ' כפול ' + (c + 1) + '"></button>'
          : '<i class="tile ' + cls + isNew + '" style="' + css + '"></i>';
      }
    }
    return '<div class="board' + (opts.labels ? ' labels' : '') + '" dir="ltr"' + (opts.tap ? '' : ' aria-hidden="true"') + '>' + h + '</div>';
  }
  const painted = () => {
    let n = 0;
    for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) if (E.box(S, topic.board.cell(r, c)) >= E.FULL) n++;
    return n;
  };

  /* ---------- welcome ---------- */
  function welcome() {
    let chosen = data.child.picture || P.pictures[0].id;
    const first = !data.child.picture;
    show('welcome', `
      <form class="panel narrow">
        <h1 tabindex="-1" data-focus>${first ? 'שלום! בונים פסיפס' : 'החלפת תמונה'}</h1>
        ${first ? `<label for="name">איך קוראים לך?</label>
        <input id="name" maxlength="20" autocomplete="off" value="${esc(data.child.name)}">` : ''}
        <fieldset><legend>איזו תמונה לבנות?</legend>
          <div class="pics">${P.pictures.map(p => `
            <label class="pic"><input type="radio" name="pic" value="${p.id}" ${p.id === chosen ? 'checked' : ''}>
              ${board({ picture: p, full: true })}<span>${p.title}</span></label>`).join('')}</div>
        </fieldset>
        <button class="go">${first ? 'מתחילים' : 'זאת התמונה'}</button>
        <a class="quiet" href="#parent">דף להורה</a>
      </form>`);
    $('form').addEventListener('submit', e => {
      e.preventDefault();
      if ($('#name')) data.child.name = $('#name').value.trim();
      data.child.picture = $('input[name=pic]:checked').value;
      save(); go('home');
    });
  }

  /* ---------- home ---------- */
  function home() {
    if (!data.child.picture) return welcome();
    const n = painted(), name = esc(data.child.name);
    const line = n === 0 ? 'כל תרגיל שלומדים צובע אבן בתמונה.'
      : n === 100 ? 'התמונה שלמה! ממשיכים לתרגל כדי לזכור.'
      : `${n} מתוך 100 אבנים כבר צבועות.`;
    show('home', `
      <header><h1 tabindex="-1" data-focus>${name ? 'שלום, ' + name : 'הפסיפס שלי'}</h1>
        <p>${line}</p></header>
      <div class="wall">${board({ labels: true, tap: true })}</div>
      <div class="side">
        ${P.topics.length > 1
          ? `<div class="topics">${P.topics.map(t => `<button data-topic="${t.id}" aria-pressed="${t === topic}">${t.title}<small>${t.grade}</small></button>`).join('')}</div>`
          : `<p class="topic">${topic.title}, ${topic.grade}</p>`}
        <button class="go" id="start">מתחילים סיבוב</button>
        <p class="hint">בערך ${data.settings.minutes} דקות. נגיעה באבן בלוח מראה את התרגיל שלה.</p>
        ${P.store.works() ? '' : '<p class="warn">הדפדפן הזה לא שומר נתונים, אולי בגלל גלישה פרטית. ההתקדמות תיעלם כשסוגרים.</p>'}
        <nav><a class="quiet" href="#picture">להחליף תמונה</a><a class="quiet" href="#parent">דף להורה</a></nav>
      </div>`);
    $('#start').addEventListener('click', startRound);
    $$('[data-topic]').forEach(b => b.addEventListener('click', () => { useTopic(b.dataset.topic); save(); home(); }));
    $$('.tile').forEach(b => b.addEventListener('click', () => peek(+b.dataset.r, +b.dataset.c)));
  }

  function peek(r, c) {
    const q = topic.board.question(r, c), d = document.createElement('dialog');
    d.innerHTML = `<h2>${ex((r + 1) + ' × ' + (c + 1) + ' = ' + topic.board.value(r, c))}</h2>${topic.explain(q)}<button class="go">סגירה</button>`;
    root.append(d);
    $('button', d).addEventListener('click', () => d.close());
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => d.remove());
    d.showModal();
  }

  /* ---------- a round ---------- */
  function startRound() {
    play = { R: E.newRound(), spent: 0, limit: data.settings.minutes * 60000, log: null, q: null, typed: '', t0: 0, phase: '' };
    show('play', `
      <header class="bar"><button class="quiet" id="stop">לסיים עכשיו</button>
        <div class="time" role="img" aria-label="התקדמות הסיבוב">${'<i></i>'.repeat(10)}</div></header>
      <section class="ask"><p class="sum" dir="ltr" aria-live="polite"></p><p class="say" aria-live="polite"></p></section>
      <section class="reply"></section>`);
    $('#stop').addEventListener('click', endRound);
    next();
  }

  // Time away from the screen doesn't count; one question adds at most 45 seconds.
  const clock = () => performance.now();
  function addTime() { play.spent += Math.min(clock() - play.t0, 45000); play.t0 = clock(); }

  function next() {
    if (play.spent >= play.limit) return endRound();
    const item = E.pick(topic, S, play.R);
    play.q = topic.ask(item, E.mode(S, item));
    play.typed = ''; play.phase = 'ask'; play.t0 = clock();
    root.classList.remove('wrong');
    $$('.time i').forEach((t, i) => t.classList.toggle('on', play.spent / play.limit * 10 > i + 0.5));
    $('.say').textContent = '';
    drawSum();
    const box = $('.reply');
    if (play.q.choices) {
      box.className = 'reply choices'; box.dir = 'ltr';
      box.innerHTML = play.q.choices.map(n => `<button class="key" data-n="${n}">${n}</button>`).join('');
    } else {
      box.className = 'reply pad'; box.dir = 'ltr';
      box.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="key" data-k="${n}">${n}</button>`).join('') +
        '<button class="key soft" data-k="del" aria-label="מחיקה">מחיקה</button><button class="key" data-k="0">0</button><button class="key ok" data-k="ok" disabled>בדיקה</button>';
    }
  }

  function drawSum(value, state) {
    $('.sum').innerHTML = play.q.parts.map(p => p === '?'
      ? `<b class="slot ${state || ''}">${value != null ? value : play.typed || '<span class="vh">כמה?</span>'}</b>`
      : `<span>${p}</span>`).join('');
  }

  function press(k) {
    if (!play || play.phase !== 'ask' || play.q.choices) return;
    if (k === 'ok') { if (play.typed) check(+play.typed); return; }
    play.typed = k === 'del' ? play.typed.slice(0, -1) : (play.typed + k).replace(/^0+(?=\d)/, '').slice(0, 3);
    drawSum();
    $('[data-k=ok]').disabled = !play.typed;
  }

  function check(given) {
    if (play.phase !== 'ask') return;
    const q = play.q, ms = clock() - play.t0, ok = given === q.answer;
    const why = ok ? null : topic.diagnose(q, given);
    const res = E.answer(topic, S, play.R, q.item, { ok, ms, mode: q.mode, slip: why && why.key });
    addTime();
    if (!play.log) { play.log = { topic: topic.id, at: new Date().toISOString() }; data.rounds.push(play.log); data.rounds = data.rounds.slice(-60); }
    Object.assign(play.log, { ms: Math.round(play.spent), n: play.R.n, ok: play.R.ok });
    save();

    if (ok) {
      play.phase = 'right';
      drawSum(given, 'right');
      $('.say').textContent = res.painted ? 'נכון! נצבעה אבן בתמונה' : 'נכון!';
      $$('.reply button').forEach(b => { b.disabled = true; if (+b.dataset.n === given) b.classList.add('right'); });
      const me = play;
      setTimeout(() => { if (play === me && me.phase === 'right') next(); }, res.painted ? 1300 : 800);
    } else {
      play.phase = 'wrong';
      root.classList.add('wrong');
      drawSum(q.answer, 'fixed');
      $('.say').innerHTML = why.html || 'עוד לא. בואו נראה איך מגיעים לתשובה.';
      const box = $('.reply');
      box.className = 'reply explain'; box.dir = 'rtl';
      box.innerHTML = topic.explain(q) + '<button class="go" id="ok">הבנתי, ממשיכים</button>';
      $('#ok').addEventListener('click', () => { addTime(); next(); });
      $('#ok').focus({ preventScroll: true });
      scrollTo(0, 0);
    }
  }

  function endRound() {
    const me = play; play = null;
    root.classList.remove('wrong');
    if (!me || !me.R.n) return go('home');
    const R = me.R, back = R.missed.filter(id => E.itemStatus(S, id) !== 'good').slice(0, 3);
    show('end', `
      <header><h1 tabindex="-1" data-focus>${R.painted.length ? 'הפסיפס גדל!' : 'סיימנו סיבוב'}</h1>
        <p>${R.n === 1 ? 'תרגיל אחד' : R.n + ' תרגילים'} בסיבוב הזה, ${R.ok === R.n ? 'כולם נכונים' : R.ok + ' נכונים'}.
        ${R.painted.length ? 'תרגילים חדשים שנצבעו: ' + R.painted.length + '.' : 'האבנים מתחזקות עם כל תרגול.'}</p></header>
      <div class="wall">${board({ fresh: R.painted })}</div>
      <div class="side">
        ${back.length ? `<div class="again"><h2>נפגוש שוב</h2>${back.map(id => `<p>${ex(topic.solved(id))}</p>`).join('')}</div>` : ''}
        <button class="go" id="home">חזרה לפסיפס</button>
        <button class="quiet" id="more">עוד סיבוב</button>
      </div>`);
    $('#home').addEventListener('click', () => go('home'));
    $('#more').addEventListener('click', startRound);
  }

  /* ---------- parent page ---------- */
  const STATUS = { good: 'יודע', learning: 'בתהליך', hard: 'קשה כרגע', new: 'עוד לא תורגל' };

  function report() {
    const g = topic.groups.map(x => Object.assign({ g: x }, E.groupStats(S, x)));
    const ids = topic.items.map(i => i.id), by = s => ids.filter(id => E.itemStatus(S, id) === s);
    const wrong = id => E.recent(S, id).filter(x => !x[0]).length;
    const rounds = data.rounds.filter(r => r.topic === topic.id);
    return {
      strong: g.filter(x => x.status === 'strong').sort((a, b) => b.acc - a.acc || a.sec - b.sec),
      weak: g.filter(x => x.status === 'weak').sort((a, b) => a.acc - b.acc),
      groups: g, good: by('good'), hard: by('hard').sort((a, b) => wrong(b) - wrong(a)),
      slow: by('good').filter(id => { const t = E.recent(S, id).filter(x => x[0]).map(x => x[1]).sort((a, b) => a - b); return t[t.length >> 1] > 9000; }),
      slips: Object.entries(S.slips).filter(x => x[1] >= 2 && topic.slips[x[0]]).sort((a, b) => b[1] - a[1]),
      rounds, total: S.total, of: ids.length
    };
  }

  function parent() {
    const R = report(), name = esc(data.child.name), early = R.total < 20;
    const focus = R.weak[0] || R.groups.filter(x => x.status === 'middle' && x.acc < 0.9).sort((a, b) => a.acc - b.acc)[0];
    const row = x => `<li><b>${x.g.title}</b><span>${x.ok} מתוך ${x.n} תשובות אחרונות נכונות${x.sec ? ', בערך ' + plural(Math.max(1, Math.round(x.sec)), 'שנייה', 'שניות') + ' לתשובה' : ''}</span></li>`;
    const day = r => new Date(r.at).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' });

    let table = '<span></span>';
    for (let c = 1; c <= 10; c++) table += `<span class="num">${c}</span>`;
    for (let r = 0; r < 10; r++) {
      table += `<span class="num">${r + 1}</span>`;
      for (let c = 0; c < 10; c++) {
        const s = E.itemStatus(S, topic.board.cell(r, c));
        table += `<i class="s-${s}" title="${STATUS[s]}">${topic.board.value(r, c)}</i>`;
      }
    }

    show('parent', `
      <div class="paper">
        <a class="quiet back" href="#home">חזרה למשחק</a>
        <h1 tabindex="-1" data-focus>${name ? 'ההתקדמות של ' + name : 'דף להורה'}</h1>
        <p class="lead">${R.total === 0 ? 'עוד אין תשובות. אחרי הסיבוב הראשון יופיעו כאן חוזקות וקשיים.'
          : `${topic.title}, ${topic.grade}. ${R.good.length} מתוך ${R.of} תרגילים כבר מוכרים היטב, אחרי ${plural(R.rounds.length, 'סיבוב אחד', 'סיבובים')} ו־${R.total} תשובות.`}
          ${early && R.total ? ' זה עדיין מעט, והתמונה תתבהר אחרי עוד סיבוב או שניים.' : ''}</p>

        ${R.total ? `
        <div class="two">
          <section><h2>חוזקות</h2>
            ${R.strong.length ? `<ul>${R.strong.slice(0, 5).map(row).join('')}</ul>`
              : '<p>עוד אין כפולות שלמות שיושבות היטב. זה מתמלא אחרי כמה סיבובים.</p>'}</section>
          <section><h2>קשיים</h2>
            ${R.weak.length ? `<ul>${R.weak.slice(0, 4).map(row).join('')}</ul>` : ''}
            ${R.hard.length ? `<p>תרגילים שכדאי לחזור עליהם:</p><p class="facts">${R.hard.slice(0, 8).map(id => ex(topic.solved(id))).join('')}</p>` : ''}
            ${!R.weak.length && !R.hard.length ? '<p>אין כרגע תרגיל שחוזר ונכשל.</p>' : ''}
            ${R.slow.length ? `<p>נכון אבל עדיין לאט:</p><p class="facts">${R.slow.slice(0, 6).map(id => ex(topic.name(id))).join('')}</p>` : ''}</section>
        </div>
        ${focus ? `<section class="tip"><h2>מה לעשות בבית</h2><p><b>${focus.g.title}.</b> ${topic.tips[focus.g.id] || ''}</p></section>` : ''}
        ${R.slips.length ? `<section><h2>סוגי טעויות שחוזרים</h2><ul>${R.slips.map(x => `<li><b>${topic.slips[x[0]]}</b><span>${x[1]} פעמים</span></li>`).join('')}</ul></section>` : ''}
        <section><h2>כל לוח הכפל</h2>
          <div class="ptable" dir="ltr">${table}</div>
          <p class="key-row">${Object.entries(STATUS).map(([k, v]) => `<span><i class="s-${k}"></i>${k === 'good' ? 'מוכר היטב' : v}</span>`).join('')}</p></section>
        <section><h2>סיבובים אחרונים</h2><ul>${R.rounds.slice(-7).reverse().map(r =>
          `<li><b>${day(r)}</b><span>${r.ok} נכונות מתוך ${r.n}, ${r.ms < 60000 ? 'פחות מדקה' : plural(Math.round(r.ms / 60000), 'דקה אחת', 'דקות')}</span></li>`).join('')}</ul></section>
        <section><button class="line" id="copy">העתקת סיכום לשליחה</button><p id="copied" role="status"></p></section>` : ''}

        <section class="settings"><h2>הגדרות</h2>
          <label for="pname">שם הילד או הילדה</label>
          <input id="pname" maxlength="20" autocomplete="off" value="${name}">
          <fieldset><legend>אורך סיבוב</legend><div class="mins">${[3, 5, 8].map(m =>
            `<label><input type="radio" name="min" value="${m}" ${m === data.settings.minutes ? 'checked' : ''}><span>${m} דקות</span></label>`).join('')}</div></fieldset>
          <p class="note">הכול נשמר רק בדפדפן הזה, במכשיר הזה. מחיקת נתוני הגלישה תמחק גם את ההתקדמות.</p>
          <div id="wipe"><button class="line danger" id="reset">מחיקת ההתקדמות והתחלה מחדש</button></div>
        </section>
      </div>`);

    $('#pname').addEventListener('input', e => { data.child.name = e.target.value.trim(); save(); });
    $$('input[name=min]').forEach(i => i.addEventListener('change', () => { data.settings.minutes = +i.value; save(); }));
    $('#reset').addEventListener('click', () => {
      $('#wipe').innerHTML = '<p><b>למחוק את כל ההתקדמות? אי אפשר לשחזר אותה.</b></p><button class="line danger" id="yes">כן, למחוק</button> <button class="line" id="no">לא, להשאיר</button>';
      $('#no').focus();
      $('#no').addEventListener('click', parent);
      $('#yes').addEventListener('click', () => { data = P.store.fresh(); useTopic(''); save(); go('home'); });
    });
    if ($('#copy')) $('#copy').addEventListener('click', async () => {
      const iso = s => '\u2066' + s + '\u2069';
      const text = [
        (data.child.name || 'סיכום תרגול') + ', ' + topic.title,
        `${R.good.length} מתוך ${R.of} תרגילים מוכרים היטב (${R.total} תשובות)`,
        R.strong.length && 'חוזקות: ' + R.strong.map(x => x.g.title).join(', '),
        R.weak.length && 'קשיים: ' + R.weak.map(x => x.g.title).join(', '),
        R.hard.length && 'לחזור על: ' + R.hard.slice(0, 8).map(id => iso(topic.name(id))).join(', ')
      ].filter(Boolean).join('\n');
      try { await navigator.clipboard.writeText(text); $('#copied').textContent = 'הסיכום הועתק. אפשר להדביק בהודעה.'; }
      catch (e) { $('#copied').innerText = text; }
    });
  }

  /* ---------- moving between screens ---------- */
  const screens = { home, parent, picture: welcome };
  function route() { play = null; root.classList.remove('wrong'); (screens[location.hash.slice(1)] || home)(); }
  function go(name) { if (location.hash.slice(1) === name) route(); else location.hash = name; }

  addEventListener('hashchange', route);
  root.addEventListener('click', e => {
    const b = e.target.closest('.reply button'); if (!b || !play) return;
    if (b.dataset.k) press(b.dataset.k);
    else if (b.dataset.n) check(+b.dataset.n);
  });
  addEventListener('keydown', e => {
    if (!play || play.phase !== 'ask' || play.q.choices || e.ctrlKey || e.metaKey) return;
    const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : e.key === 'Enter' && !(document.activeElement && document.activeElement.id === 'stop') ? 'ok' : '';
    if (k) { e.preventDefault(); press(k); }
  });
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = clock();
    else if (play && hiddenAt) play.t0 += clock() - hiddenAt;
  });

  useTopic(data.topic);
  route();
})(globalThis.Psifas = globalThis.Psifas || {});
