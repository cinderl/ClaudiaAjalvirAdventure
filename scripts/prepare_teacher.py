#!/usr/bin/env python3
"""Extract the teacher's running poses into a transparent sprite sheet."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_green_matte
from prepare_bull import largest_component

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'Teacher.png'
OUT = ROOT / 'src/generated/teacher-running.png'
WAVE_OUT = ROOT / 'src/generated/teacher-wave.png'
BOUNDS = ((280, 445), (475, 650), (675, 850), (870, 1045))
WAVE_BOUNDS = (115, 235, 410, 440)
FRAME_WIDTH, FRAME_HEIGHT = 100, 138


def clean_teacher_frame(image):
    """Remove green in gaps and despill the outline without trimming the pose."""
    image = remove_green_matte(image, edge_connected_only=False)
    pixels = image.load()
    width, height = image.size
    edge = {(x, y) for y in range(height) for x in range(width) if pixels[x, y][3] == 0}
    for _ in range(2):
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


def main():
    sheet = Image.open(SOURCE).convert('RGBA')
    if sheet.size != (1146, 864):
        raise SystemExit(f'Teacher sprite sheet size changed; review crop bounds: {sheet.size}')
    output = Image.new('RGBA', (FRAME_WIDTH * len(BOUNDS), FRAME_HEIGHT))
    for index, (left, right) in enumerate(BOUNDS):
        frame = largest_component(clean_teacher_frame(sheet.crop((left, 440, right, 635))))
        frame.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
        frame = clean_teacher_frame(frame)
        output.alpha_composite(frame, (index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2, FRAME_HEIGHT - frame.height))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUT, optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)}')

    wave = largest_component(clean_teacher_frame(sheet.crop(WAVE_BOUNDS)))
    wave.save(WAVE_OUT, optimize=True)
    print(f'Wrote {WAVE_OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
