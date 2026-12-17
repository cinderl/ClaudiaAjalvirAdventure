#!/usr/bin/env python3
"""Extract Mum's running and jumping poses into transparent frames."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_black_matte
from prepare_bull import largest_component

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


def main():
    sheet = Image.open(SOURCE).convert('RGBA')
    if sheet.size != SHEET_SIZE:
        raise SystemExit(f'Mum sprite sheet size changed; review crop boundaries: {sheet.size}')

    output = Image.new('RGBA', (FRAME_WIDTH * len(BOUNDS), FRAME_HEIGHT))
    for index, (left, right) in enumerate(BOUNDS):
        frame = largest_component(remove_black_matte(sheet.crop((left, 440, right, 635))))
        frame.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
        output.alpha_composite(frame, (index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2, FRAME_HEIGHT - frame.height))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUT, optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)}')

    jump = largest_component(remove_black_matte(sheet.crop(JUMP_BOUNDS)))
    jump.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
    jump_frame = Image.new('RGBA', (FRAME_WIDTH, FRAME_HEIGHT))
    jump_frame.alpha_composite(jump, ((FRAME_WIDTH - jump.width) // 2, FRAME_HEIGHT - jump.height))
    jump_frame.save(JUMP_OUT, optimize=True)
    print(f'Wrote {JUMP_OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
