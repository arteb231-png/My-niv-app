# Козак прокопав Землю наскрізь

Вертикальний мультфільм, 61 секунда, один політ камери. Щоб відтворити рендер, накладіть `../time-stop/engine.patch` на рушій animation-engine і з його папки запустіть:

    xvfb-run -a python <ця папка>/render_film.py preview
    xvfb-run -a python <ця папка>/check_film.py <ця папка>/out/preview.mp4
