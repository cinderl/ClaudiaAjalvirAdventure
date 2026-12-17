#!/usr/bin/env python3
"""Prepare the countryside panorama, platform art and animated wildlife sheets."""
from pathlib import Path

from PIL import Image

from prepare_art import remove_black_matte, remove_green_matte
from prepare_bull import largest_component

ROOT = Path(__file__).resolve().parents[1]
GENERATED = ROOT / 'src/generated'


def remove_hunter_green_matte(image):
    """Remove the green screen, including enclosed gaps and edge spill.

    Hunter's sheet can enclose green inside the arms/rifle, beyond the
    connected area reachable from the crop edge. Clear any remaining vivid
    green pixels after removing the connected matte.
    """
    frame = remove_green_matte(image)
    pixels = frame.load()
    for y in range(frame.height):
        for x in range(frame.width):
            red, green, blue, alpha = pixels[x, y]
            if alpha and green > 170 and green > red * 1.3 and green > blue * 1.3:
                pixels[x, y] = (0, 0, 0, 0)
    return frame


def extract_frame_sheet(source_name, crops, frame_size, keep_all_components=False, matte_remover=remove_black_matte):
    source = Image.open(ROOT / 'img' / source_name).convert('RGB')
    output = Image.new('RGBA', (frame_size[0] * len(crops), frame_size[1]))
    for index, bounds in enumerate(crops):
        frame = matte_remover(source.crop(bounds))
        if not keep_all_components:
            frame = largest_component(frame)
        frame.thumbnail((frame_size[0] - 8, frame_size[1] - 4), Image.Resampling.LANCZOS)
        # Resampling can turn fully transparent green-screen edge pixels into
        # faint green halos. Key once more at the final sprite resolution.
        if matte_remover is remove_hunter_green_matte:
            frame = remove_hunter_green_matte(frame)
            pixels = frame.load()
            for y in range(frame.height):
                for x in range(frame.width):
                    red, green, blue, alpha = pixels[x, y]
                    if alpha < 16:
                        pixels[x, y] = (0, 0, 0, 0)
        output.alpha_composite(frame, (index * frame_size[0] + (frame_size[0] - frame.width) // 2,
                                       frame_size[1] - frame.height))
    return output


def frame_sheet(source_name, output_name, crops, frame_size, keep_all_components=False, matte_remover=remove_black_matte):
    output = extract_frame_sheet(source_name, crops, frame_size, keep_all_components, matte_remover)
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
    frame_sheet('Hunter.png', 'hunter-running.png', hunter, (112, 116), matte_remover=remove_hunter_green_matte)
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
