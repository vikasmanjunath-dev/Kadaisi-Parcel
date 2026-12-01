#!/bin/sh
# Rebuild the 3D web videos from the film. Needed if the film or the shot corrections change.
#
#   scripts/film3d/make.sh MODEL_DIR FILM.mp4 WORK_DIR
#
# macOS 14+ (for the subject cut-outs), Xcode command line tools, ffmpeg, python with torch,
# transformers, numpy, scipy and Pillow, and the model depth-anything/Depth-Anything-V2-Small-hf
# (Apache-2.0, about 99 MB) in MODEL_DIR. Needs about 3 GB free in WORK_DIR.
#
# Hand corrections per shot are in tune.py. The shot list, caption times and picture crop in these
# scripts, and in src/content/camera.ts and film.ts, describe this particular film.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
model="$1"; film="$2"; work="$3"; out="$here/../../public/media"
mkdir -p "$work"
[ -f "$work/raw_depth.npy" ] || python3 -I "$here/layers.py" "$model" "$film" "$work"      # slow: a few minutes
python3 -I "$here/clean.py" "$film" "$work"                                                 # lift the captions off
swiftc -O "$here/vision.swift" -o "$work/vision"
python3 -I "$here/cutout.py" "$work/top.mp4" "$work/vision" "$work"                         # subject cut-outs
python3 -I "$here/build.py" "$work" "$work/top.mp4" "$work/strip.mp4"                       # depth + background + corrections

# stacked: picture without captions, then the strip described in build.py
stack() { # name width pictureHeight stripHeight crf audioRate
  ffmpeg -v error -y -i "$film" -i "$work/top.mp4" -i "$work/strip.mp4" -filter_complex \
    "[1:v]scale=$2:$3,setsar=1[c];[2:v]scale=$2:$4:flags=bicubic,setsar=1[s];[c][s]vstack=inputs=2[v]" \
    -map "[v]" -map 0:a -c:v libx264 -preset slow -tune animation -crf "$5" -g 12 -bf 0 -pix_fmt yuv420p $([ "$6" = copy ] && echo "-c:a copy" || echo "-c:a aac -b:a $6") -movflags +faststart "$out/film3d-layers-$1.mp4"
}
stack wide 1920 804 670 26 copy
stack small 984 408 340 27 64k

# flat copy for browsers without WebGL, at the film's own resolution
ffmpeg -v error -y -i "$film" -vf crop=1920:804:0:138 -c:v libx264 -preset slow -tune animation -crf 27 -g 12 -bf 0 -pix_fmt yuv420p -c:a copy -movflags +faststart "$out/film-wide.mp4"
