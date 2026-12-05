#!/bin/bash
# Повний аналіз п'ятірки 14–18 (STYLE §14). usage: analysis/retro15/run.sh short14_pravda ...
cd "$(dirname "$0")/../.."
for v in "$@"; do
  f=shorts/$v.mp4; o=analysis/retro15/$v
  python3 style/check_style.py $f --json $o.check.json > $o.check.txt 2>&1
  python3 style/detail_metrics.py $f > $o.detail.txt 2>&1
  python3 style/hard_cuts.py $f > $o.cuts.txt 2>&1
  python3 analysis/originals3/frame_metrics.py $f $o.frames.csv > /dev/null 2>&1
  echo "done $v"
done
