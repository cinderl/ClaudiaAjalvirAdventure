#!/usr/bin/env python3
"""Extract the eight bull poses into an embedded, transparent sprite sheet."""
from pathlib import Path
from collections import deque

from PIL import Image

from prepare_art import remove_black_matte

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'bull.jpg'
OUT = ROOT / 'src/generated/bull-running.png'
SHEET_SIZE = (1568, 746)
FRAME_WIDTH = 128
FRAME_HEIGHT = 86
FRAME_SCALE = 0.48
# Overlap slightly so tails at the cell boundaries are not clipped. Stray
# pieces from adjacent poses are removed as separate connected components.
BOUNDS = ((0, 207), (195, 401), (388, 591), (576, 779),
          (767, 964), (952, 1155), (1146, 1350), (1338, 1568))


def largest_component(image):
    """Discard fragments from neighboring poses and isolated JPEG specks."""
    width, height = image.size
    pixels = image.load()
    remaining = {(x, y) for y in range(height) for x in range(width) if pixels[x, y][3] > 0}
    largest = set()
    while remaining:
        start = remaining.pop()
        component = {start}
        queue = deque([start])
        while queue:
            x, y = queue.popleft()
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    point = (x + dx, y + dy)
                    if point in remaining:
                        remaining.remove(point)
                        component.add(point)
                        queue.append(point)
        if len(component) > len(largest):
            largest = component
    for y in range(height):
        for x in range(width):
            if (x, y) not in largest:
                pixels[x, y] = (0, 0, 0, 0)
    return image.crop(image.getbbox())


def main():
    sheet = Image.open(SOURCE).convert('RGB')
    if sheet.size != SHEET_SIZE:
        raise SystemExit(f'Bull sprite sheet size changed; review crop boundaries: {sheet.size}')

    # y=451 excludes the separate painted ground shadows. All poses share the
    # same scale and feet anchor, independent of their varying bounding boxes.
    output = Image.new('RGBA', (FRAME_WIDTH * 8, FRAME_HEIGHT))
    for index, (left, right) in enumerate(BOUNDS):
        crop = sheet.crop((left, 280, right, 451))
        frame = largest_component(remove_black_matte(crop))
        frame = frame.resize((round(frame.width * FRAME_SCALE), round(frame.height * FRAME_SCALE)), Image.Resampling.LANCZOS)
        output.alpha_composite(frame, (index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2, FRAME_HEIGHT - frame.height))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUT, optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
