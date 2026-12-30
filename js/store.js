/* Saves progress in this browser only (localStorage). Nothing is sent anywhere. */
(function (P) {
  'use strict';
  const KEY = 'psifas.v1';
  let works = true;

  function fresh() {
    return {
      v: 1,
      child: { name: '', picture: '' },
      settings: { minutes: 5 },
      topic: '',      // id of the topic chosen last
      topics: {},     // topicId -> engine state
      rounds: []      // { topic, at, ms, n, ok }
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) { localStorage.setItem(KEY + '.test', '1'); localStorage.removeItem(KEY + '.test'); return fresh(); }
      const d = JSON.parse(raw), f = fresh();
      return Object.assign(f, d, {
        child: Object.assign(f.child, d.child),
        settings: Object.assign(f.settings, d.settings)
      });
    } catch (e) { works = false; return fresh(); }
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); works = true; }
    catch (e) { works = false; }
  }

  P.store = { load, save, fresh, works: () => works };
})(globalThis.Psifas = globalThis.Psifas || {});
