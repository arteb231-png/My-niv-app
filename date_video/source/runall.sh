#!/bin/bash
# Повний рендер Cycles (з відновленням: готові EXR пропускаються) і постобробка в PNG.
# PY — python із bpy 5.3. Запускати з теки source/ після `node bxrun.js dbx` і `bbuild.py -- dbx`.
cd "$(dirname "$0")"
PY=${PY:-python}
$PY blender/brender.py -- dbx dexr all 0/1 4 > drender.log 2>&1
$PY blender/bpost.py dbx dexr dfin all > dpost.log 2>&1
echo FIN >> dpost.log
