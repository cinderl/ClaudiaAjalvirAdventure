#!/usr/bin/env python3
"""Prepare Dad and the supplied patio platform artwork for the game."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_black_matte, remove_green_matte

ROOT = Path(__file__).resolve().parents[1]
GENERATED = ROOT / 'src/generated'
DAD_BOUNDS = ((280, 445), (475, 650), (675, 850), (870, 1045))
PLATFORM_BOUNDS = ((105, 126, 435, 200), (925, 125, 1225, 235), (105, 328, 430, 462))


def create_panorama(background):
    """Extend the intact patio with reflected sides whose edges meet exactly.

    Reflection avoids a hard left-to-right wrap and preserves the detail in the
    original centre panel without stretching, blurring or blending buildings.
    """
    panel = background.crop((0, 0, 1344, 675)).convert('RGB')
    reflected = panel.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    panorama = Image.new('RGB', (panel.width * 3, panel.height))
    panorama.paste(reflected, (0, 0))
    panorama.paste(panel, (panel.width, 0))
    panorama.paste(reflected, (panel.width * 2, 0))
    return panorama


def main():
    GENERATED.mkdir(parents=True, exist_ok=True)
    dad = Image.open(ROOT / 'img/Dad.png').convert('RGBA')
    if dad.size != (1146, 864):
        raise SystemExit(f'Dad sprite sheet size changed; review crop bounds: {dad.size}')
    output = Image.new('RGBA', (400, 138))
    for index, (left, right) in enumerate(DAD_BOUNDS):
        frame = remove_green_matte(dad.crop((left, 440, right, 635)))
        frame.thumbnail((100, 138), Image.Resampling.LANCZOS)
        output.alpha_composite(frame, (index * 100 + (100 - frame.width) // 2, 138 - frame.height))
    output.save(GENERATED / 'dad-running.png', optimize=True)

    platforms = Image.open(ROOT / 'img/HomePatioPlatforms.png').convert('RGB')
    if platforms.size != (1344, 756):
        raise SystemExit(f'Patio platform sheet size changed; review crop bounds: {platforms.size}')
    for index, bounds in enumerate(PLATFORM_BOUNDS):
        remove_black_matte(platforms.crop(bounds)).save(GENERATED / f'patio-platform-{index}.png', optimize=True)

    # Keep the garden above the ground line; physical ground and pits are drawn separately.
    background = Image.open(ROOT / 'img/HomePatio.png').convert('RGB')
    if background.size != (1344, 756):
        raise SystemExit(f'Patio panorama size changed; review ground line: {background.size}')
    background.crop((0, 0, 1344, 675)).save(GENERATED / 'patio-background.jpg', quality=92)
    create_panorama(background).save(GENERATED / 'patio-panorama.jpg', quality=92, subsampling=0)
    background.crop((0, 675, 1344, 756)).save(GENERATED / 'patio-ground.png', optimize=True)


if __name__ == '__main__':
    main()
