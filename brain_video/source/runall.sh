#!/bin/bash
# Повний рендер Cycles (з відновленням: готові EXR пропускаються) і постобробка в PNG.
# PY — python із bpy 5.3. Запускати з теки source/ після `node bxrun.js sbx` і `bbuild.py -- sbx`.
cd "$(dirname "$0")"
PY=${PY:-python}
$PY blender/brender.py -- sbx sexr all 0/1 4 > srender.log 2>&1
$PY blender/bpost.py sbx sexr sfin all > spost.log 2>&1
echo FIN >> spost.log
