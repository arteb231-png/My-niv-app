#!/usr/bin/env bash
# series/render.sh OUTDIR WORKERS STEP [draft] -- "ep:seg:f0:f1" ...   кадри серії йдуть в OUTDIR/e<ep>/  (докачує пропущені)
OUT=$1; W=$2; export STEP=$3; export DR=$4; shift 4; export OUT
one(){ IFS=: read ep seg a b <<< "$1"; fr=$(seq -s, $a $STEP $b); python3 engine/render.py --scene nv --q "ep=$ep&seg=$seg" --frames "$fr" $DR --skip-existing --out $OUT/e$ep > $OUT/log_${ep}_${seg}_$a.log 2>&1 || echo "FAIL $1"; }
export -f one; mkdir -p $OUT; printf "%s\n" "$@" | xargs -P $W -I{} bash -c 'one {}'; echo DONE
