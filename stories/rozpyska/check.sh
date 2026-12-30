#!/bin/bash
# check.sh kind n - перевірка рушія n частинами одночасно
cd "$(dirname "$0")"; mkdir -p out/log
for i in $(seq 0 $(($2 - 1))); do
  xvfb-run -a /root/animation-engine/.venv/bin/python tools/film.py . check $1 $i $2 > out/log/$1-$i.txt 2>&1 &
done; wait; cat out/log/$1-*.txt | grep -v llvmpipe | cut -c1-500
