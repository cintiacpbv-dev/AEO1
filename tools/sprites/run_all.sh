#!/bin/bash
cd /root/blend
for s in "$@"; do
  RUNMAIN=1 timeout 3000 ./venv/bin/python -I scripts/render_human.py -- $s /root/blend/out/$s "" > logs/$s.log 2>&1
  echo "DONE $s $(grep -c ANIM logs/$s.log)" >> logs/progress.txt
done
