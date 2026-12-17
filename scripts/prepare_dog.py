#!/usr/bin/env python3
"""Extract the eight supplied dog poses into an embedded-ready sprite sheet."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_black_matte

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'Dog.jpg'
OUT = ROOT / 'src/generated/dog-running.png'
SHEET_SIZE = (2288, 1088)
FRAME_WIDTH = 128
FRAME_HEIGHT = 86
BOUNDS = ((40, 314), (332, 576), (588, 890), (900, 1158),
          (1162, 1418), (1428, 1700), (1716, 1950), (1958, 2242))


def main():
    if not SOURCE.exists():
        raise SystemExit(f'Missing dog artwork source: {SOURCE}')
    sheet = Image.open(SOURCE).convert('RGB')
    if sheet.size != SHEET_SIZE:
        raise SystemExit(f'Dog sprite sheet size changed; review crop boundaries: {sheet.size}')

    output = Image.new('RGBA', (FRAME_WIDTH * 8, FRAME_HEIGHT))
    for index, (left, right) in enumerate(BOUNDS):
        crop = sheet.crop((left, 390, right, 675))
        frame = remove_black_matte(crop)
        frame.thumbnail((116, 78), Image.Resampling.LANCZOS)
        x = index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2
        y = FRAME_HEIGHT - frame.height - 2
        output.alpha_composite(frame, (x, y))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUT, optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)} ({output.width}x{output.height})')


if __name__ == '__main__':
    main()
