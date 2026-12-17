#!/usr/bin/env python3
"""Prepare the supplied Claudia illustration for the self-contained release.

The source JPEG is only a build-time input. Connected near-black JPEG background
pixels become transparent; coloured interior pixels are left intact. Each pose
is stored as a data URI in a JavaScript module and later inlined by esbuild.
"""
from collections import deque
from pathlib import Path
from PIL import Image
import base64
import io
import json

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'claudiapixelart.jpg'
RUNNING_SOURCE = ROOT / 'img' / 'ClaudiaRunning.jpg'
OUT = ROOT / 'src/generated/claudia-art.js'

# Hand-reviewed source rectangles. Tight transparent bounds are found afterwards.
POSES = {
    'idle': (216, 35, 411, 359),
    'wave': (431, 365, 680, 700),
    'jump': (189, 968, 452, 1310),
    'fall': (778, 1070, 1027, 1354),
    'crouch': (1124, 1076, 1350, 1354),
    'side': (1491, 996, 1704, 1354),
}

# The running poses are not evenly spaced. These boundaries fall in the black
# gaps between poses (including their shadows), rather than cutting the sheet
# into eight equal cells and including pieces of neighboring hair or shoes.
RUNNING_BOUNDARIES = (0, 289, 523, 770, 1006, 1249, 1482, 1734, 2048)
RUNNING_SHEET_SIZE = (2048, 512)
# Frame labels control animation order; interchange the second and fourth poses.
RUNNING_FRAME_NAMES = ('run1', 'run4', 'run3', 'run2', 'run5', 'run6', 'run7', 'run8')

# The pale floor ellipses are part of the original JPEGs. Limit removal to
# their hand-reviewed rows so similarly coloured pixels in Claudia stay intact.
SHADOW_ROWS = {
    'idle': (337, 350), 'wave': (675, 688),
    'jump': (1317, 1332), 'fall': (1317, 1332),
    'crouch': (1316, 1332), 'side': (1317, 1332),
}
RUNNING_SHADOW_ROWS = (397, 409)


def remove_floor_shadow(image, top, bottom):
    """Remove the warm-grey ellipse, retaining the coloured shoes above it."""
    image = image.convert('RGBA')
    pixels = image.load()
    for y in range(max(0, top), min(image.height, bottom)):
        for x in range(image.width):
            r, g, b, alpha = pixels[x, y]
            if max(r, g, b) >= 34 and max(r, g, b) - min(r, g, b) <= 48:
                pixels[x, y] = (r, g, b, 0)
    return image


def remove_black_matte(image):
    """Flood only neutral dark pixels connected to the crop's outer edge.

    This avoids making Claudia's dark shoes, backpack and outlines transparent
    merely because they happen to be dark. A small soft edge reduces JPEG halo.
    """
    image = image.convert('RGBA')
    pixels = image.load()
    width, height = image.size
    candidates = set()
    for y in range(height):
        for x in range(width):
            r, g, b, _ = pixels[x, y]
            if max(r, g, b) < 63 and max(r, g, b) - min(r, g, b) < 32:
                candidates.add((x, y))
    queue = deque()
    seen = set()
    for x in range(width):
        queue.extend(((x, 0), (x, height - 1)))
    for y in range(height):
        queue.extend(((0, y), (width - 1, y)))
    while queue:
        point = queue.popleft()
        if point in seen or point not in candidates:
            continue
        seen.add(point)
        x, y = point
        r, g, b, alpha = pixels[x, y]
        brightness = max(r, g, b)
        pixels[x, y] = (r, g, b, min(alpha, 0 if brightness < 34 else int((63 - brightness) * 255 / 29)))
        queue.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
    bbox = image.getbbox()
    if bbox:
        image = image.crop(bbox)
    return image


def main():
    if not SOURCE.exists():
        raise SystemExit(f'Missing artwork source: {SOURCE}')
    source = Image.open(SOURCE)
    encoded = {}
    for name, rect in POSES.items():
        pose = source.crop(rect)
        top, bottom = SHADOW_ROWS[name]
        pose = remove_floor_shadow(pose, top - rect[1], bottom - rect[1])
        pose = remove_black_matte(pose)
        buffer = io.BytesIO()
        pose.save(buffer, format='PNG', optimize=True)
        encoded[name] = 'data:image/png;base64,' + base64.b64encode(buffer.getvalue()).decode('ascii')
        print(f'{name:8} {pose.width:3}x{pose.height:<3} {len(buffer.getvalue()) // 1024:3} KiB')
    if not RUNNING_SOURCE.exists():
        raise SystemExit(f'Missing running sprite sheet: {RUNNING_SOURCE}')
    running_sheet = Image.open(RUNNING_SOURCE)
    if running_sheet.size != RUNNING_SHEET_SIZE:
        raise SystemExit(f'Running sprite sheet size changed; review crop boundaries: {running_sheet.size}')
    for index, (left, right) in enumerate(zip(RUNNING_BOUNDARIES, RUNNING_BOUNDARIES[1:])):
        frame = running_sheet.crop((left, 0, right, running_sheet.height))
        frame = remove_floor_shadow(frame, *RUNNING_SHADOW_ROWS)
        frame = remove_black_matte(frame)
        buffer = io.BytesIO()
        frame.save(buffer, format='PNG', optimize=True)
        name = RUNNING_FRAME_NAMES[index]
        encoded[name] = 'data:image/png;base64,' + base64.b64encode(buffer.getvalue()).decode('ascii')
        print(f'{name:8} {frame.width:3}x{frame.height:<3} {len(buffer.getvalue()) // 1024:3} KiB')
    # Repeat run2 as run4 and move the previous run4 pose to run5.
    encoded['run5'] = encoded['run4']
    encoded['run4'] = encoded['run2']
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        '/** Generated by scripts/prepare_art.py. Do not edit by hand. */\n'
        'export const CLAUDIA_ART = ' + json.dumps(encoded, separators=(',', ':')) + ';\n',
        encoding='utf-8',
    )
    print(f'Wrote {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
