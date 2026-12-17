"""Prepare Mum's supplied flip-flop animation strip into transparent frames."""

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'img' / 'flipflop.png'
OUTPUT = ROOT / 'src' / 'generated' / 'flipflop.png'
FRAME_COUNT = 8
FRAME_SIZE = (128, 128)
MIN_FRAME_GAP = 24


def find_frame_bounds(sheet):
    alpha = sheet.getchannel('A')
    pixels = alpha.load()
    active_columns = [
        any(pixels[x, y] > 8 for y in range(sheet.height))
        for x in range(sheet.width)
    ]
    spans = []
    start = None
    last_active = None
    for x, active in enumerate(active_columns):
        if active:
            if start is None:
                start = x
            last_active = x
        elif start is not None and x - last_active >= MIN_FRAME_GAP:
            spans.append((start, last_active + 1))
            start = None
            last_active = None
    if start is not None:
        spans.append((start, last_active + 1))
    if len(spans) != FRAME_COUNT:
        raise ValueError(f'Expected {FRAME_COUNT} separated flip-flop poses, found {len(spans)}: {spans}')
    return spans


def prepare():
    sheet = Image.open(SOURCE).convert('RGBA')
    frames = []
    for index, (left, right) in enumerate(find_frame_bounds(sheet)):
        frame = sheet.crop((max(0, left - 4), 0, min(sheet.width, right + 4), sheet.height))
        alpha = frame.getchannel('A')
        bounds = alpha.getbbox()
        if not bounds:
            raise ValueError(f'Flip-flop frame {index + 1} is empty')
        frame = frame.crop(bounds)
        frame.thumbnail((FRAME_SIZE[0] - 12, FRAME_SIZE[1] - 12), Image.Resampling.LANCZOS)
        canvas = Image.new('RGBA', FRAME_SIZE, (0, 0, 0, 0))
        canvas.alpha_composite(frame, ((FRAME_SIZE[0] - frame.width) // 2, (FRAME_SIZE[1] - frame.height) // 2))
        frames.append(canvas)

    output = Image.new('RGBA', (FRAME_SIZE[0] * FRAME_COUNT, FRAME_SIZE[1]))
    for index, frame in enumerate(frames):
        output.alpha_composite(frame, (index * FRAME_SIZE[0], 0))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    output.save(OUTPUT, optimize=True)
    print(f'Wrote {OUTPUT.relative_to(ROOT)} ({FRAME_COUNT} frames, {FRAME_SIZE[0]}x{FRAME_SIZE[1]} each)')


if __name__ == '__main__':
    prepare()
