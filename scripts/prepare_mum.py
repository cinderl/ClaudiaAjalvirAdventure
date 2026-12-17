#!/usr/bin/env python3
"""Extract Mum's running and jumping poses into transparent frames."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_black_matte

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'Mum.png'
OUT = ROOT / 'src/generated/mum-running.png'
JUMP_OUT = ROOT / 'src/generated/mum-jump.png'
SHEET_SIZE = (1146, 864)
FRAME_WIDTH = 100
FRAME_HEIGHT = 138
JUMP_BOUNDS = (115, 615, 290, 850)

# Four running poses in the third row of the replacement sheet.
BOUNDS = ((280, 445), (475, 650), (675, 850), (870, 1045))
MIN_COMPONENT_PIXELS = 50
PALETTE_BACKGROUND_DISTANCE = 8


def remove_palette_background(image):
    """Remove only connected pixels matching the sheet's near-black palette.

    Mum's dark trousers meet the black matte, so simple brightness flood-fill
    deletes the legs. Compare edge-connected pixels to the actual palette
    background instead, retaining dark blue and brown sprite colors.
    """
    image = image.convert('RGBA')
    pixels = image.load()
    width, height = image.size
    corners = [pixels[x, y][:3] for x, y in (
        (0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1),
    )]
    # The replacement sheet's corners are exact opaque black.
    background = (0, 0, 0)

    def is_background(x, y):
        r, g, b, alpha = pixels[x, y]
        return alpha > 0 and max(abs(r - background[0]), abs(g - background[1]), abs(b - background[2])) <= PALETTE_BACKGROUND_DISTANCE

    queue = []
    for x in range(width):
        queue.extend(((x, 0), (x, height - 1)))
    for y in range(height):
        queue.extend(((0, y), (width - 1, y)))
    seen = set()
    cursor = 0
    while cursor < len(queue):
        x, y = queue[cursor]
        cursor += 1
        if (x, y) in seen or not (0 <= x < width and 0 <= y < height) or not is_background(x, y):
            continue
        seen.add((x, y))
        pixels[x, y] = (0, 0, 0, 0)
        queue.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
    bbox = image.getchannel('A').getbbox()
    return image.crop(bbox) if bbox else image


def keep_pose_components(image):
    """Keep the body and separated legs/shoes, dropping tiny matte specks."""
    image = image.convert('RGBA')
    width, height = image.size
    pixels = image.load()
    remaining = {(x, y) for y in range(height) for x in range(width) if pixels[x, y][3] > 0}
    keep = set()
    while remaining:
        start = remaining.pop()
        component = {start}
        queue = [start]
        for x, y in queue:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    point = (x + dx, y + dy)
                    if point in remaining:
                        remaining.remove(point)
                        component.add(point)
                        queue.append(point)
        if len(component) >= MIN_COMPONENT_PIXELS:
            keep.update(component)

    for y in range(height):
        for x in range(width):
            if (x, y) not in keep:
                pixels[x, y] = (0, 0, 0, 0)
    bbox = image.getchannel('A').getbbox()
    return image.crop(bbox) if bbox else image


def main():
    sheet = Image.open(SOURCE).convert('RGBA')
    if sheet.size != SHEET_SIZE:
        raise SystemExit(f'Mum sprite sheet size changed; review crop boundaries: {sheet.size}')

    output = Image.new('RGBA', (FRAME_WIDTH * len(BOUNDS), FRAME_HEIGHT))
    for index, (left, right) in enumerate(BOUNDS):
        frame = keep_pose_components(remove_palette_background(sheet.crop((left, 440, right, 635))))
        frame.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
        output.alpha_composite(frame, (index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2, FRAME_HEIGHT - frame.height))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUT, optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)}')

    jump = keep_pose_components(remove_palette_background(sheet.crop(JUMP_BOUNDS)))
    jump.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
    jump_frame = Image.new('RGBA', (FRAME_WIDTH, FRAME_HEIGHT))
    jump_frame.alpha_composite(jump, ((FRAME_WIDTH - jump.width) // 2, FRAME_HEIGHT - jump.height))
    jump_frame.save(JUMP_OUT, optimize=True)
    print(f'Wrote {JUMP_OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
