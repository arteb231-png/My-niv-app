#!/bin/bash
# look.sh step a b - контактний аркуш кадрів
cd "$(dirname "$0")"; xvfb-run -a /root/animation-engine/.venv/bin/python tools/film.py . look "$@"
