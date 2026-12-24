#!/bin/sh
set -eu
frames=$(mktemp -d)
trap 'rm -rf "$frames"' EXIT
python twintest/tour.py "$frames"
ffmpeg -loglevel error -y -framerate 1/9 -i "$frames/%02d.png" -vf fps=5 -c:v libx264 -crf 22 -preset slow -g 150 -pix_fmt yuv420p -movflags +faststart web/twintest/tour.mp4
