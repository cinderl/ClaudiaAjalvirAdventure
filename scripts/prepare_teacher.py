#!/usr/bin/env python3
"""Extract the teacher's running poses into a transparent sprite sheet."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_green_matte
from prepare_bull import largest_component

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'img' / 'Teacher.png'
OUT = ROOT / 'src/generated/teacher-running.png'
BOUNDS = ((280, 445), (475, 650), (675, 850), (870, 1045))
FRAME_WIDTH, FRAME_HEIGHT = 100, 138


def main():
    sheet = Image.open(SOURCE).convert('RGBA')
    if sheet.size != (1146, 864):
        raise SystemExit(f'Teacher sprite sheet size changed; review crop bounds: {sheet.size}')
    output = Image.new('RGBA', (FRAME_WIDTH * len(BOUNDS), FRAME_HEIGHT))
    for index, (left, right) in enumerate(BOUNDS):
        frame = largest_component(remove_green_matte(sheet.crop((left, 440, right, 635))))
        frame.thumbnail((FRAME_WIDTH, FRAME_HEIGHT), Image.Resampling.LANCZOS)
        output.alpha_composite(frame, (index * FRAME_WIDTH + (FRAME_WIDTH - frame.width) // 2, FRAME_HEIGHT - frame.height))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUT, optimize=True)
    print(f'Wrote {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
