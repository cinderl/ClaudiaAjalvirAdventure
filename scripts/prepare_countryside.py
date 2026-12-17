#!/usr/bin/env python3
"""Prepare the countryside panorama, platform art and animated wildlife sheets."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_black_matte
from prepare_bull import largest_component

ROOT = Path(__file__).resolve().parents[1]
GENERATED = ROOT / 'src/generated'


def frame_sheet(source_name, output_name, crops, frame_size, keep_all_components=False):
    source = Image.open(ROOT / 'img' / source_name).convert('RGB')
    output = Image.new('RGBA', (frame_size[0] * len(crops), frame_size[1]))
    for index, bounds in enumerate(crops):
        frame = remove_black_matte(source.crop(bounds))
        if not keep_all_components:
            frame = largest_component(frame)
        frame.thumbnail((frame_size[0] - 8, frame_size[1] - 4), Image.Resampling.LANCZOS)
        output.alpha_composite(frame, (index * frame_size[0] + (frame_size[0] - frame.width) // 2,
                                       frame_size[1] - frame.height))
    output.save(GENERATED / output_name, optimize=True)
    print(f'Wrote src/generated/{output_name}')


def main():
    GENERATED.mkdir(parents=True, exist_ok=True)

    # The source panorama has a flat blue band beneath the actual landscape.
    background = Image.open(ROOT / 'img/Countrysidebg.jpg').convert('RGB')
    background.crop((0, 0, background.width, 790)).save(GENERATED / 'countryside-background.jpg', quality=91)

    platforms = Image.open(ROOT / 'img/Countrysideplatforms.jpg').convert('RGB')
    ground = remove_black_matte(platforms.crop((0, 1000, 512, platforms.height)))
    ground.save(GENERATED / 'countryside-ground.png', optimize=True)
    # Separate grassy islands from the source sheet. Their art is rendered
    # independently of the narrow collision surface, so it can retain a
    # naturally varied rocky underside. These crops avoid all wooden crates.
    island_crops = [
        (0, 745, 270, 880),
        (620, 715, 900, 870),
        (990, 730, 1310, 875),
        (1750, 540, 2112, 740),
    ]
    for index, bounds in enumerate(island_crops):
        island = remove_black_matte(platforms.crop(bounds))
        island.save(GENERATED / f'countryside-platform-{index}.png', optimize=True)
    obsolete_platform = GENERATED / 'countryside-platform.png'
    if obsolete_platform.exists():
        obsolete_platform.unlink()

    hunter = [(index * 286, 310, (index + 1) * 286, 760) for index in range(8)]
    frame_sheet('Hunter.jpg', 'hunter-running.png', hunter, (112, 116))
    veal = [(index * 294, 350, (index + 1) * 294, 690) for index in range(8)]
    frame_sheet('Veal.jpg', 'veal-running.png', veal, (100, 84))
    seal = [(index * 286, 350, (index + 1) * 286, 710) for index in range(8)]
    frame_sheet('Seal.jpg', 'seal-running.png', seal, (100, 88))

    # Use complete poses from the walking row. In particular, avoid the
    # top-row second pose, whose detached head was being discarded at extraction.
    peacock = [(x, 970, x + width, 1290) for x, width in
               [(130, 320), (480, 320), (820, 320), (1160, 340)]]
    # Preserve disconnected outline/details too; the complete pose crop is
    # reviewed, so dropping components could remove the head or feet.
    frame_sheet('PavoReal.jpg', 'peacock-running.png', peacock, (112, 116), keep_all_components=True)


if __name__ == '__main__':
    main()
