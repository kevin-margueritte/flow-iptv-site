#!/bin/zsh
# Régénère les images et vidéos du site à partir des captures brutes de l'app.
# Usage : _tools/build-assets.sh [images|videos|icons|all]
# Dossier ignoré par GitHub Pages (préfixe « _ », Jekyll ne le publie pas).
set -euo pipefail
SITE=${0:A:h:h}
RAW=${RAW:-/Volumes/SSD/DevCache/iptv/shots-real-v3-work/raw}
PREV=${PREV:-/Volumes/SSD/DevCache/iptv/previews-v3}
ICON=${ICON:-/Users/kevin.margueritte/workspaces/iptv/.worktrees/feat/improvements-8a7708/App/Assets/Assets.xcassets/AppIcon-SansTexte.appiconset/icon-1024.png}
what=${1:-all}

# nom:largeurs (la première est la grande). L'orientation EXIF des captures paysage est appliquée.
shots=(
  tv-home:1600,960
  tv-zap-banner:1600,960
  tv-guide:1600,960
  tv-series-detail:1600,960
  tv-pairing:1600,960
  tv-multiview-focus:1600,960
  ipad-home:1000,600
  ipad-multiview:1400,800
  iphone-home:640,400
)
# langue du site -> dossier des captures
typeset -A shotloc=( fr fr-FR en en-US de de-DE es es-ES it it pt pt-BR )
# langue du site -> vidéo (les autres langues retombent sur l'anglais dans main.js)
typeset -A vidloc=( fr fr-FR en en-US es es-ES de de-DE it it pt pt-BR )

if [[ $what == images || $what == all ]]; then
  for l in ${(k)shotloc}; do
    out=$SITE/assets/shots/$l; mkdir -p $out
    for s in $shots; do
      name=${s%%:*}; widths=(${(s:,:)${s#*:}})
      src=$RAW/${shotloc[$l]}/$name.png
      for w in $widths; do
        magick $src -auto-orient -strip -resize ${w}x -quality 52 $out/$name-$w.avif
        magick $src -auto-orient -strip -resize ${w}x -quality 80 -define webp:method=6 $out/$name-$w.webp
      done
      print "$l/$name"
    done
    # Carte « Regarder en replay » découpée dans la capture Apple TV (mise en avant flottante).
    for w in 1200 700; do
      magick $RAW/${shotloc[$l]}/tv-programme-replay.png -auto-orient -strip -crop 3488x928+176+616 +repage -resize ${w}x -quality 55 $out/replay-card-$w.avif
      magick $RAW/${shotloc[$l]}/tv-programme-replay.png -auto-orient -strip -crop 3488x928+176+616 +repage -resize ${w}x -quality 82 $out/replay-card-$w.webp
      # Rangée d'épisodes d'une série (Apple TV).
      magick $RAW/${shotloc[$l]}/tv-series-detail-episodes.png -auto-orient -strip -crop 3150x730+330+924 +repage -resize ${w}x -quality 55 $out/episodes-card-$w.avif
      magick $RAW/${shotloc[$l]}/tv-series-detail-episodes.png -auto-orient -strip -crop 3150x730+330+924 +repage -resize ${w}x -quality 82 $out/episodes-card-$w.webp
    done
  done
fi

if [[ $what == videos || $what == all ]]; then
  for l in ${(k)vidloc}; do
    src=$PREV/${vidloc[$l]}/iphone.mp4
    [[ -f $src ]] || { print "absent : $src"; continue; }
    out=$SITE/assets/video; mkdir -p $out
    t=$(awk '$1=="iphone.mp4"{print $2}' $PREV/${vidloc[$l]}/poster.txt 2>/dev/null); t=${t:-1.6}
    ffmpeg -loglevel error -y -i $src -vf "scale=590:-2" -c:v libx264 -preset slow -crf 27 -profile:v high -pix_fmt yuv420p \
      -c:a aac -b:a 96k -movflags +faststart $out/flow-$l.mp4 || { print "vidéo illisible (en cours d'écriture ?) : $src"; rm -f $out/flow-$l.mp4; continue; }
    ffmpeg -loglevel error -y -ss $t -i $src -frames:v 1 -vf "scale=590:-2" $out/poster-$l.png
    magick $out/poster-$l.png -quality 80 $out/poster-$l.webp && rm $out/poster-$l.png
    print "vidéo $l : $(du -h $out/flow-$l.mp4 | cut -f1)"
  done
fi

if [[ $what == icons || $what == all ]]; then
  out=$SITE/assets/brand; mkdir -p $out
  magick $ICON -resize 180x180 -strip $out/apple-touch-icon.png
  magick $ICON -resize 96x96 -strip -quality 85 $out/icon-96.webp
  magick $ICON -resize 192x192 -strip -quality 85 $out/icon-192.webp
  magick $ICON -resize 32x32 -strip $out/favicon-32.png
fi
