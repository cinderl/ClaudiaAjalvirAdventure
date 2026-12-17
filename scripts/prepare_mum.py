#!/usr/bin/env python3
"""Extract Mum's running and jumping poses into transparent frames."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_black_matte
from prepare_bull import largest_component

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'Mum.jpg'
OUT = ROOT / 'src/generated/mum-running.png'
JUMP_OUT = ROOT / 'src/generated/mum-jump.png'
SHEET_SIZE = (1824, 1376)
FRAME_WIDTH = 100
FRAME_HEIGHT = 138
JUMP_BOUNDS = (780, 1070, 1025, 1376)

# The shadow below each pose is excluded. Rectangles fall in the black gaps.
BOUNDS = ((450, 700), (775, 1020), (1090, 1335), (1400, 1655))


def main():
    sheet = Image.open(SOURCE).convert('RGB')
    if sheet.size != SHEET_SIZE:
        raise SystemExit(f'Mum sprite sheet size changed; review crop boundaries: {sheet.size}')

    output = Image.new('RGBA', (FRAME_WIDTH * len(BOUNDS), FRAME_HEIGHT))
    for index, (left, right) in enumerate(BOUNDS):
        frame = largest_component(remove_black_matte(sheet.crop((left, 710, right, 980))))
        frame.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
        output.alpha_composite(frame, (index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2, FRAME_HEIGHT - frame.height))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUT, optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)}')

    jump = remove_black_matte(sheet.crop(JUMP_BOUNDS))
    jump.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
    jump_frame = Image.new('RGBA', (FRAME_WIDTH, FRAME_HEIGHT))
    jump_frame.alpha_composite(jump, ((FRAME_WIDTH - jump.width) // 2, FRAME_HEIGHT - jump.height))
    jump_frame.save(JUMP_OUT, optimize=True)
    print(f'Wrote {JUMP_OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
