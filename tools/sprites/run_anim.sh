#!/bin/bash
cd /root/blend
for spec in "jinete 0" "oveja 0" "jabali 0" "lobo -90"; do
  set -- $spec
  rm -rf out/$1
  ./venv/bin/python -I scripts/render_animal.py -- $1 /root/blend/out/$1 $2 1,2,3,4,5 > logs/$1.log 2>&1
  echo "DONE $1 $?" >> logs/progress.txt
done
