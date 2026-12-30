# פסיפס: תרגול חשבון לילדים

גרסה ראשונה: כיתה ג', לוח הכפל. אתר סטטי, בלי שרת, בלי הרשמה ובלי ספריות חיצוניות.
ההתקדמות נשמרת רק בדפדפן (localStorage).

## העלאה ל-GitHub Pages

1. פותחים מאגר חדש ב-GitHub (Public).
2. Add file > Upload files, וגוררים לשם את **התוכן** של התיקייה, כך ש-`index.html` נמצא בשורש המאגר.
3. Settings > Pages > Deploy from a branch > `main`, `/ (root)` > Save.
4. אחרי דקה או שתיים האתר עולה בכתובת `https://<user>.github.io/<repo>/`.

לניסיון במחשב אפשר פשוט לפתוח את `index.html` בלחיצה כפולה.

## Structure

| File | Role |
|---|---|
| `js/topics/*.js` | One file per topic: questions, drawn explanations, parent tips |
| `js/engine.js` | Adaptive difficulty and progress. Knows nothing about multiplication |
| `js/app.js` | Screens: welcome, home, round, round end, parent page |
| `js/store.js` | localStorage |
| `js/pictures.js` | Mosaic pictures, 10x10 letters |
| `css/style.css` | All styling |

## Adding a topic or a grade

1. Copy `js/topics/multiplication.js`, change `id`, `grade`, `title` and the content.
2. Add one `<script>` line in `index.html`, before `js/app.js`.

With two or more topics, the home screen shows a topic picker by itself. Progress is kept per topic `id`, so never rename an `id` once children have used it.

A topic is an object pushed to `Psifas.topics`:

| Field | What it is |
|---|---|
| `id`, `grade`, `title` | Identity and names on screen |
| `items` | `[{ id, difficulty }]`, difficulty 1 (easy) to 5 (hard) |
| `ask(item, mode)` | Returns `{ item, mode, parts, answer, choices? }`. `mode` is `choice`, `type` or `missing`. `parts` is the sum on screen, `'?'` marks the blank. Answers are whole numbers, 0 to 999 |
| `explain(q)` | HTML of the drawn explanation |
| `diagnose(q, given)` | `{ key, html }`: what probably went wrong. Empty strings are fine |
| `slips` | `key` -> name of the mistake, for the parent page |
| `name(id)`, `solved(id)` | `"7 × 8"` and `"7 × 8 = 56"` |
| `board` | 10x10: `cell(r,c)` -> item id, `value(r,c)`, `question(r,c)` -> what `explain` needs |
| `groups` | `[{ id, title, items }]`: how the parent page groups results |
| `tips` | group `id` -> what to do at home |

Current limits: the board is always 10x10 and its labels and the tile pop-up assume `row × column`. A topic that isn't a table (fractions, word problems) will need a small change in `board()`, `peek()` and the parent table in `js/app.js`.

## Tuning the difficulty (`js/engine.js`)

- `FULL`: box from which a tile is coloured.
- `RETRY_GAP`: how many questions pass before a missed one returns.
- `step` in `answer()`: how fast the level moves.
- `fast` / `slow` in `answer()`: time limits in milliseconds.

Fonts: Suez One and Assistant, SIL Open Font License (see `fonts/`).
