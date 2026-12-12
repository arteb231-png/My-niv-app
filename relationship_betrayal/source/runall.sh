#!/bin/bash
# Повний рендер Cycles (з відновленням: готові EXR пропускаються) і постобробка в PNG.
# PY — python із bpy 5.3. Запускати з теки source/ після `node bxrun.js cbx` і `bbuild.py -- cbx`.
cd "$(dirname "$0")"
PY=${PY:-python}
$PY blender/brender.py -- cbx cexr all 0/1 4 > crender.log 2>&1
$PY blender/bpost.py cbx cexr cfin all > cpost.log 2>&1
echo FIN >> cpost.log
