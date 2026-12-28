#!/bin/sh
# encode.sh <folder with frames, frames.json> <folder with track.wav> <output.mp4>
set -e
python3 - "$1" <<'P'
import json, sys
d = sys.argv[1]; f = json.load(open(d + '/frames.json'))
open(d + '/list.txt', 'w').write('ffconcat version 1.0\n' + ''.join(f"file {x['name']}\nduration {x['n']/30:.6f}\n" for x in f) + f"file {f[-1]['name']}\n")
print(sum(x['n'] for x in f), 'frames,', len(f), 'different')
P
ffmpeg -y -v error -f concat -safe 0 -i "$1/list.txt" -i "$2/track.wav" -af loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000 \
  -vf fps=30,scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -crf 19 -tune animation -c:a aac -b:a 160k -ac 2 -movflags +faststart -shortest \
  -metadata title="Tandem walkthrough" "$3"
