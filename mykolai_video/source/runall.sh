#!/bin/bash
cd "$(dirname "$0")"
W=1080 node render.js frames 0 907 1 auto > log_a.txt 2>&1 &
W=1080 node render.js frames 908 1814 1 auto > log_b.txt 2>&1 &
wait; echo DONE >> log_a.txt
