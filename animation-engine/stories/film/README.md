# «Мій дім»: увесь фільм і обкладинки

    # covers: four posters 1080 x 1920 (needs a display, see the skill)
    python stories/covers/draw.py 2160
    python stories/covers/poster.py 2160
    # film: the three finished parts with a poster between them; needs stories/treiler*/out/picture1080.mp4 and mix.wav
    python stories/film/join.py
