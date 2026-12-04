# Тест «Тостер і лід» (12 с)

Тестове відео за книгою правил «Картки у 3D», ред. 13 (`../../kniga-pravyl-kartky-3d-r13.md`).

- Герой: C03 «Хлопець у білій футболці» (кольори з паспорта §15.1). Аркуша-зображення в репозиторії немає, тому риг намальовано кодом за описом паспорта.
- Один дубль (одне місце + один час) → 0 жорстких склейок; камера весь час рухається (`CAM` + дихання).
- Озвучка: ElevenLabs (голос Leonid Polishchuk, eleven_v4), `audio/voice.mp3`. Шуми й музика синтезовані: `audio/sfx.py`.

## Збірка
```bash
npm i
node render.mjs --scale 0.5 --stills 0.5,3.8,8.2   # пробні кадри → out/test
node render.mjs --scale 1 --out out/frames          # 360 кадрів, відновлюється після перезапуску
python3 -I tone_check.py out/frames                 # тон за §4.1
python3 -I audio/sfx.py audio/sfx.wav audio/music.wav
# мікс і відео — див. make_video.sh
./make_video.sh
```
