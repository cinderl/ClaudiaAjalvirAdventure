#!/usr/bin/env python3
"""Extract the eight flying stork poses into an embedded-ready sprite sheet."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_black_matte

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'stork.jpg'
OUT = ROOT / 'src/generated/stork-flying.png'
SHEET_SIZE = (1824, 1376)
FRAME_WIDTH = 160
FRAME_HEIGHT = 110


def main():
    if not SOURCE.exists():
        raise SystemExit(f'Missing stork artwork source: {SOURCE}')
    sheet = Image.open(SOURCE).convert('RGB')
    if sheet.size != SHEET_SIZE:
        raise SystemExit(f'Stork sprite sheet size changed; review 4x2 crop grid: {sheet.size}')

    output = Image.new('RGBA', (FRAME_WIDTH * 8, FRAME_HEIGHT))
    for index in range(8):
        row, column = divmod(index, 4)
        crop = sheet.crop((column * 456, row * 688, (column + 1) * 456, (row + 1) * 688))
        frame = remove_black_matte(crop)
        frame.thumbnail((round(FRAME_WIDTH * 0.92), round(FRAME_HEIGHT * 0.92)), Image.Resampling.LANCZOS)
        x = index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2
        y = FRAME_HEIGHT - frame.height - 2
        output.alpha_composite(frame, (x, y))
        print(f'frame {index + 1}: {frame.width}x{frame.height}')

    OUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUT, optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)} ({output.width}x{output.height})')


if __name__ == '__main__':
    main()
