# «Вагон, який чекає»

Вертикальний анімаційний фільм ~53 с за «Єдиною книгою правил», персонажі в стилі В (напівоб'ємний), рендер у Three.js.

- `personazhi/` — конструктор персонажів (`character.js`, `face.js`), склад (`chars.js`), модельний лист (`model-sheet.png`, `node shot.mjs && python3 meas.py && python3 sheet.py`).
- `film/` — сцена (`film.js`, `locations.js`, `world.js`), шот-лист (`shot-list.md`), озвучка (`voice.mp3`, `words.json`), звук (`audio.py`), рендер (`node render.mjs 0 1578 720 1280`), готове відео `vagon.mp4`.

Сервер для рендеру: `python3 -m http.server 8767` у цій теці.
