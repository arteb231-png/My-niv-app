#!/usr/bin/env bash
# швидка перевірка: draft.sh EP STEP -> out/d/e<EP> (540x960) + out/d/e<EP>.jpg
E=$1; ST=${2:-14}; rm -rf out/d/e$E; mkdir -p out/d; node series/ranges.mjs $E | awk -v e=$E '{print e":"$1":"$3":"$4}' | DRAFT=1 STEP=$ST xargs -P${P:-3} -n1 timeout 280 python3 series/shoot.py out/d 2>&1 | grep -v DONE; python3 series/sheet.py out/d/e$E out/d/e$E.jpg 13 150
