#!/usr/bin/env python3
"""Prints for the studio wall: sharp WebP stills of each Premium piece, made from the large PNGs that
premium-frames.mjs saves with FRAMES_RAW. Run from the repo root:

    (cd apps/web/public && python3 -m http.server 8767 &)
    FRAMES_RAW=/tmp/raw node scripts/premium-frames.mjs new-piece another-piece
    python3 scripts/studio-prints.py /tmp/raw new-piece another-piece

It writes apps/web/public/prints/<key>-1..4.webp (800 px), <key>-small.webp (400) and <key>-large.webp (1600, the
best still), and notes the best still in apps/web/src/prints.json. A piece without prints falls back to its small
frames in public/frames, so nothing breaks when a new one is added; it only looks less sharp. Needs Pillow.
"""
import json, os, sys
from PIL import Image

# The still that shows a piece at its best, where that is not the second one.
BEST = {
    'dot-matrix-reveal': 3, 'particle-morph': 3, 'record-wall': 1, 'grid-collage': 3, 'liquid-cursor-reveal': 3, 'page-flythrough': 1, 'click-momentum': 1,
    'particle-disintegration': 1, 'genie-scroll': 1, 'product-flip': 1, 'hyperspace-tunnel': 1, 'clip-path-reveal': 3, 'cylinder-carousel': 2, 'elastic-scroll': 1,
    'staircase-strips': 3, 'walkthrough-zoom': 1, 'colour-memory': 3, 'darkroom-develop': 4, 'material-monogram': 1, 'fold-send': 1, 'digit-roll': 1, 'fanned-cards': 1, 'still-life-light': 1, 'search-cloud': 1,
    'price-ladder': 3, 'versus-split': 1, 'glyph-ice': 1, 'dial-spiral': 1, 'copy-pile': 4, 'proximity-bind': 4, 'mixtape-meter': 4, 'channel-dive': 1, 'filter-gate': 1,
    'workbench-hero': 3, 'fortune-ring': 1, 'oversize-claim': 4, 'leader-menu': 1, 'many-hands': 1, 'signal-from-noise': 4, 'clear-skies': 3, 'crowd-spot': 4,
    'pebble-cairn': 4, 'field-plates': 1, 'declassified': 4, 'format-fan-out': 1, 'exploded-view': 1, 'tag-grid': 3, 'prop-sandwich': 1, 'slope-settle': 4,
    'capsule-chain': 4, 'finish-roll': 3, 'void-figure': 1, 'gather-strip': 1, 'set-the-table': 4, 'toss-stack': 1, 'pass-and-stamp': 4, 'three-make-one': 1,
    'brace-yourself': 3, 'layer-the-park': 4, 'bloom-under-type': 3, 'sing-along-subtitles': 1, 'pocket-finds': 1, 'weight-weather': 4, 'rack-focus': 3,
    'porthole-companion': 1, 'lit-districts': 3, 'lift-to-read': 1, 'one-key': 3, 'front-page': 3, 'counted-sentence': 1, 'six-slips': 4, 'fold-index': 4,
    'day-spine': 1, 'strands': 1, 'whos-in-which-room': 1, 'what-happens-next': 1, 'distance-card': 1, 'trail-questions': 1, 'press-kit-mark': 1, 'window-match': 3,
}
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'apps', 'web')
raw, keys = sys.argv[1], sys.argv[2:]
out, book = os.path.join(root, 'public', 'prints'), os.path.join(root, 'src', 'prints.json')
os.makedirs(out, exist_ok=True)
if not keys:
    keys = sorted({f.rsplit('-', 1)[0] for f in os.listdir(raw) if f.endswith('.png')})
index = json.load(open(book))
for key in keys:
    shots = [os.path.join(raw, f'{key}-{n}.png') for n in (1, 2, 3, 4)]
    if not all(os.path.exists(s) for s in shots):
        print('skipped, needs four stills:', key)
        continue
    best = BEST.get(key, 2)
    for n, shot in enumerate(shots, 1):
        im = Image.open(shot).convert('RGB')
        im.resize((800, 500), Image.LANCZOS).save(f'{out}/{key}-{n}.webp', quality=74, method=5)
        if n == best:
            im.resize((400, 250), Image.LANCZOS).save(f'{out}/{key}-small.webp', quality=74, method=5)
            im.resize((1600, 1000), Image.LANCZOS).save(f'{out}/{key}-large.webp', quality=74, method=5)
    index[key] = best
json.dump(dict(sorted(index.items())), open(book, 'w'), indent=0)
open(book, 'a').write('\n')
print(len(keys), 'pieces,', round(sum(os.path.getsize(os.path.join(out, f)) for f in os.listdir(out)) / 1e6, 1), 'MB')
