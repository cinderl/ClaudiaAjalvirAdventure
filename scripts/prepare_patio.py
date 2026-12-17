#!/usr/bin/env python3
"""Prepare Dad and the supplied patio platform artwork for the game."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_black_matte, remove_green_matte

ROOT = Path(__file__).resolve().parents[1]
GENERATED = ROOT / 'src/generated'
DAD_BOUNDS = ((280, 445), (475, 650), (675, 850), (870, 1045))
DAD_WAVE_BOUNDS = (115, 625, 285, 850)
DAD_WAVE_OUT = GENERATED / 'dad-wave.png'
PLATFORM_BOUNDS = ((105, 126, 435, 200), (925, 125, 1225, 235), (105, 328, 430, 462))


def clean_dad_frame(image):
    """Remove enclosed green-screen gaps and despill only the sprite edge."""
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
        frame = clean_dad_frame(dad.crop((left, 440, right, 635)))
        frame.thumbnail((100, 138), Image.Resampling.LANCZOS)
        # Scaling may reintroduce green through interpolation at transparent edges.
        frame = clean_dad_frame(frame)
        output.alpha_composite(frame, (index * 100 + (100 - frame.width) // 2, 138 - frame.height))
    output.save(GENERATED / 'dad-running.png', optimize=True)

    dad_wave = clean_dad_frame(dad.crop(DAD_WAVE_BOUNDS))
    dad_wave.save(DAD_WAVE_OUT, optimize=True)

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
