/* Mosaic pictures, 10 by 10. One letter per tile; colours below. */
(function (P) {
  'use strict';
  P.colors = {
    w: '#2f8fb3', v: '#57aecb', c: '#bfe0e2', o: '#ee8a2b', y: '#f6c445', r: '#cf2f46',
    p: '#f0a3a0', k: '#26323f', n: '#8a5a34', g: '#6f9440', s: '#e0c48a', l: '#ffffff'
  };
  P.pictures = [
    { id: 'fish', title: 'דג', rows: [
      'wwwwwvwwww', 'wvwwwwwwvw', 'wwoooowwwr', 'woooyoowrr', 'okooyyoorr',
      'ooooyyoorr', 'woooyoowrr', 'wwoooowwwr', 'wvwrrwwwvw', 'sgsssgssgs'] },
    { id: 'pomegranate', title: 'רימון', rows: [
      'cccrcrcrcc', 'ccccrrrccc', 'cccrrrrrcg', 'ccrrrrrrrg', 'crrrppprrr',
      'crrpypyprr', 'crrpyypprr', 'crrrppprrr', 'ccrrrrrrrc', 'ccccrrrccc'] },
    { id: 'hoopoe', title: 'דוכיפת', rows: [
      'cccckckckc', 'ccccoooooc', 'cccooooocc', 'kkkokooccc', 'cccooooccc',
      'ccccooklcc', 'ccccoklklc', 'cccccoklkl', 'nnnnnknnnn', 'cggcccccgg'] }
  ];
})(globalThis.Psifas = globalThis.Psifas || {});
