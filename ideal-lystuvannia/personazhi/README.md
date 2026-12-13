# «Ідеальне листування»: персонажі (стиль Б, Three.js)

- `chars.js` — склад і коди персонажів за осями конструктора.
- `character.js` — генератор (голова, «пенал», руки, ноги, зачіски, деталі, контур, сплющення 0,25).
- `face.js` — декаль обличчя і 17 виразів.
- `index.html` — сцени: `?view=line|sil|expr|tone`, `rot` (±35°), `preset=day|cafe|night|dawn`.
- `shot.mjs` — headless-рендер у `renders/` (потрібен `python3 -m http.server 8765` у цій теці).
- `meas.py` — вимір L*/b* голови; `sheet.py` — збирає `model-sheet.png`.

Запуск: `npm i && python3 -m http.server 8765 & node shot.mjs && python3 meas.py && python3 sheet.py`
