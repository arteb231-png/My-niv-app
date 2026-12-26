# Козак вимкнув тертя

Вертикальний мультфільм, 68 секунд. Щоб відтворити рендер, накладіть `../time-stop/engine.patch` на рушій animation-engine і з його папки запустіть:

    xvfb-run -a python <ця папка>/render_film.py preview
    xvfb-run -a python <ця папка>/check_film.py <ця папка>/out/preview.mp4

Cover: from the engine folder run `xvfb-run -a .venv/bin/python <repo>/stories/covers.py no-friction cover.jpg` (1080x1920).
