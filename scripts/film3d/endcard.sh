#!/bin/sh
# Removes the two credit lines under "THE LAST PARCEL" on the end card (from 56.2s).
#   scripts/film3d/endcard.sh IN.mp4 OUT.mp4 CRF 'x,y,w,h' ['x,y,w,h' ...]
# One box per copy of the picture in the frame. Full 1920x1080 film: 400,640,1120,106
set -eu
in="$1"; out="$2"; crf="$3"; shift 3
f=""
for b in "$@"; do
  IFS=, read -r x y w h <<EOT
$b
EOT
  f="$f${f:+,}delogo=x=$x:y=$y:w=$w:h=$h:enable='gte(t,56.2)'"
done
ffmpeg -v error -y -i "$in" -vf "$f" -c:v libx264 -preset slow -crf "$crf" -g 6 -bf 0 -pix_fmt yuv420p -c:a copy -movflags +faststart "$out"
