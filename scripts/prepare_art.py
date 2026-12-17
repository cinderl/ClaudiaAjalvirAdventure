#!/usr/bin/env python3
"""Prepare Claudia's supplied PNG artwork for the self-contained release."""
from collections import deque
from pathlib import Path
from PIL import Image
import base64
import io
import json

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'claudiapixelart.png'
RUNNING_SOURCE = ROOT / 'img' / 'ClaudiaRunning.png'
OUT = ROOT / 'src/generated/claudia-art.js'

# Hand-reviewed bounds for the new 1146x864 sheet. Tight transparent bounds are
# found after removing the connected black matte.
POSES = {
    'idle': (120, 20, 275, 230),
    'wave': (265, 230, 435, 440),
    'jump': (115, 615, 290, 850),
    'fall': (475, 635, 655, 850),
    'crouch': (700, 675, 865, 850),
    'side': (930, 620, 1070, 850),
}

# The eight replacement running poses are arranged left-to-right. These bounds
# avoid touching hair/shoes at sheet cell edges.
RUNNING_BOUNDARIES = (0, 289, 523, 770, 1006, 1249, 1482, 1734, 2048)
RUNNING_SHEET_SIZE = (2048, 512)
# The new sheet's eight poses are in visual order except for the established
# run animation's second/fourth-frame swap.
RUNNING_FRAME_NAMES = ('run1', 'run4', 'run3', 'run2', 'run5', 'run6', 'run7', 'run8')


def remove_black_matte(image):
    """Flood the connected black matte, retaining dark sprite details.

    This avoids making dark shoes, backpack and outlines transparent merely
    because they happen to be dark. The PNG matte has clean edges.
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
        pixels[x, y] = (r, g, b, 0)
        queue.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
    bbox = image.getbbox()
    if bbox:
        image = image.crop(bbox)
    return image


def remove_green_matte(image, minimum_green=80, edge_connected_only=True):
    """Remove green-screen pixels, optionally including enclosed background gaps."""
    image = image.convert('RGBA')
    pixels = image.load()
    width, height = image.size

    def is_green(x, y):
        r, g, b, alpha = pixels[x, y]
        return alpha > 0 and g > minimum_green and g > r * 1.18 and g > b * 1.18

    queue = deque()
    seen = set()
    for x in range(width):
        queue.extend(((x, 0), (x, height - 1)))
    for y in range(height):
        queue.extend(((0, y), (width - 1, y)))
    while queue:
        x, y = queue.popleft()
        if (x, y) in seen or not (0 <= x < width and 0 <= y < height) or not is_green(x, y):
            continue
        seen.add((x, y))
        pixels[x, y] = (0, 0, 0, 0)
        queue.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
    if not edge_connected_only:
        for y in range(height):
            for x in range(width):
                if is_green(x, y):
                    pixels[x, y] = (0, 0, 0, 0)
    bbox = image.getbbox()
    return image.crop(bbox) if bbox else image


def main():
    if not SOURCE.exists():
        raise SystemExit(f'Missing artwork source: {SOURCE}')
    source = Image.open(SOURCE).convert('RGBA')
    encoded = {}
    for name, rect in POSES.items():
        pose = remove_black_matte(source.crop(rect))
        buffer = io.BytesIO()
        pose.save(buffer, format='PNG', optimize=True)
        encoded[name] = 'data:image/png;base64,' + base64.b64encode(buffer.getvalue()).decode('ascii')
        print(f'{name:8} {pose.width:3}x{pose.height:<3} {len(buffer.getvalue()) // 1024:3} KiB')
    if not RUNNING_SOURCE.exists():
        raise SystemExit(f'Missing running sprite sheet: {RUNNING_SOURCE}')
    running_sheet = Image.open(RUNNING_SOURCE).convert('RGBA')
    if running_sheet.size != RUNNING_SHEET_SIZE:
        raise SystemExit(f'Running sprite sheet size changed; review crop boundaries: {running_sheet.size}')
    for index, (left, right) in enumerate(zip(RUNNING_BOUNDARIES, RUNNING_BOUNDARIES[1:])):
        frame = running_sheet.crop((left, 0, right, running_sheet.height))
        frame = remove_black_matte(frame)
        buffer = io.BytesIO()
        frame.save(buffer, format='PNG', optimize=True)
        name = RUNNING_FRAME_NAMES[index]
        encoded[name] = 'data:image/png;base64,' + base64.b64encode(buffer.getvalue()).decode('ascii')
        print(f'{name:8} {frame.width:3}x{frame.height:<3} {len(buffer.getvalue()) // 1024:3} KiB')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        '/** Generated by scripts/prepare_art.py. Do not edit by hand. */\n'
        'export const CLAUDIA_ART = ' + json.dumps(encoded, separators=(',', ':')) + ';\n',
        encoding='utf-8',
    )
    print(f'Wrote {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
