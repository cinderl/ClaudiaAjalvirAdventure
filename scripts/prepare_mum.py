#!/usr/bin/env python3
"""Extract Mum's running and jumping poses into transparent frames."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_green_matte

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'Mum.png'
OUT = ROOT / 'src/generated/mum-running.png'
JUMP_OUT = ROOT / 'src/generated/mum-jump.png'
WAVE_OUT = ROOT / 'src/generated/mum-wave.png'
SHEET_SIZE = (1146, 864)
FRAME_WIDTH = 100
FRAME_HEIGHT = 138
JUMP_BOUNDS = (115, 615, 290, 850)
WAVE_BOUNDS = (265, 235, 430, 440)

# Four running poses in the third row of the replacement sheet.
BOUNDS = ((280, 445), (475, 650), (675, 850), (870, 1045))
MIN_COMPONENT_PIXELS = 50


def remove_green_spill_edges(image, radius=2):
    """Despill green-screen tint on the sprite edge without removing its outline."""
    image = image.convert('RGBA')
    pixels = image.load()
    width, height = image.size
    edge = {
        (x, y) for y in range(height) for x in range(width)
        if pixels[x, y][3] == 0
    }
    for _ in range(radius):
        edge.update(
            (x + dx, y + dy)
            for x, y in tuple(edge)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
            if 0 <= x + dx < width and 0 <= y + dy < height
        )

    for x, y in edge:
        r, g, b, alpha = pixels[x, y]
        if alpha and g > max(r, b) + 4 and g > max(r, b) * 1.18:
            pixels[x, y] = (r, max(r, b), b, alpha)
    return image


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
        frame = keep_pose_components(remove_green_spill_edges(
            remove_green_matte(sheet.crop((left, 440, right, 635)), minimum_green=80, edge_connected_only=False),
        ))
        frame.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
        # Resampling can blend a faint green fringe back into edge pixels, and
        # can reconnect pixels inside small gaps (notably the arm/bag area).
        frame = remove_green_matte(frame, minimum_green=35, edge_connected_only=False)
        frame = remove_green_spill_edges(frame, radius=3)
        output.alpha_composite(frame, (index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2, FRAME_HEIGHT - frame.height))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUT, optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)}')

    jump = keep_pose_components(remove_green_spill_edges(
        remove_green_matte(sheet.crop(JUMP_BOUNDS), minimum_green=80, edge_connected_only=False),
    ))
    jump.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
    jump = remove_green_matte(jump, minimum_green=35, edge_connected_only=False)
    jump = remove_green_spill_edges(jump, radius=3)
    jump_frame = Image.new('RGBA', (FRAME_WIDTH, FRAME_HEIGHT))
    jump_frame.alpha_composite(jump, ((FRAME_WIDTH - jump.width) // 2, FRAME_HEIGHT - jump.height))
    jump_frame.save(JUMP_OUT, optimize=True)
    print(f'Wrote {JUMP_OUT.relative_to(ROOT)}')

    wave = keep_pose_components(remove_green_spill_edges(
        remove_green_matte(sheet.crop(WAVE_BOUNDS), edge_connected_only=False),
    ))
    wave = remove_green_spill_edges(remove_green_matte(wave, minimum_green=35, edge_connected_only=False), radius=3)
    wave.save(WAVE_OUT, optimize=True)
    print(f'Wrote {WAVE_OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
