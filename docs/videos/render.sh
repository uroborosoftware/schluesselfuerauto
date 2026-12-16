#!/bin/zsh
# Renders the films in 1920x1080, levels them to -14 LUFS and writes 1280x720 web copies to public/videos.
# First once: npm install, and .tools/bin/ffmpeg + .tools/bin/ffprobe linked to the two npm packages.
cd "${0:A:h}" || exit 1
export PATH="$PWD/.tools/bin:$PATH"
node films.mjs $1 || exit 1
mkdir -p renders
for dir in clips/${1:-*}(/); do
  id=${dir:t}; raw="renders/$id.raw.mp4"; web="../../public/videos/$id"
  echo "== $id"
  (cd "$dir" && ../../node_modules/.bin/hyperframes render --quiet --fps 30 -o "../../$raw") || exit 1
  m=$(ffmpeg -hide_banner -nostats -i "$raw" -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null - 2>&1 | tail -12)
  v() { echo "$m" | grep "\"$1\"" | sed -E 's/.*: "(.*)".*/\1/' }
  ffmpeg -y -loglevel error -i "$raw" -vf scale=1280:720 -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p \
    -af "loudnorm=I=-14:TP=-1:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset):linear=true" \
    -ar 48000 -c:a aac -b:a 96k -movflags +faststart "$web.mp4" || exit 1
  ffmpeg -y -loglevel error -ss 9 -i "$web.mp4" -frames:v 1 -q:v 4 "$web.jpg"
  rm "$raw"
done
ls -la ../../public/videos
