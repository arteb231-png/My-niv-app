# Тестове відео 10 с · 720×1280 · 30 fps

Зроблено за `RULEBOOK_UNIFIED.md` (v2.0).

- `test_video.mp4` — готовий ролик: H.264, вшиті субтитри, AAC 48 кГц стерео, −14 LUFS.
- `contact_sheet.png` — контактний аркуш, кадр кожні 25 кадрів.
- `source/` — вихідні файли: Three.js r170 у headless Chromium; персонажі — 2D-картки у 3D.

## Пересобрати ролик
1. Встановити залежності: `cd source && npm i three@0.170.0 playwright`.
2. Відрендерити кадри: `node render.js frames 0 299 1 205 232`. Розмиття руху діє на кадрах 205–232.
3. Зібрати звук: `audio/mix.sh`.
4. Зібрати відео: `./assemble.sh`.
5. Перевірити метрики §23: `python3 metrics.py frames`.
