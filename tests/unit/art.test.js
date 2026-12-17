import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { CLAUDIA_ART } from '../../src/generated/claudia-art.js';

test('running frames come from the replacement sheet in the reviewed animation order', () => {
  assert.notEqual(CLAUDIA_ART.run1, CLAUDIA_ART.run4);
  assert.notEqual(CLAUDIA_ART.run2, CLAUDIA_ART.run4);
  assert.notEqual(CLAUDIA_ART.run5, CLAUDIA_ART.run4);
});

test('artwork preparation removes connected mattes without erasing dark interior details', () => {
  execFileSync('python3', ['-B', '-c', `
import sys
sys.path.insert(0, 'scripts')
from PIL import Image
from prepare_art import RUNNING_FRAME_NAMES, remove_black_matte, remove_green_matte

assert RUNNING_FRAME_NAMES == ('run1', 'run4', 'run3', 'run2', 'run5', 'run6', 'run7', 'run8')

# Edge-connected matte is transparent, while a separated dark sprite detail
# and colored artwork stay opaque.
image = Image.new('RGBA', (7, 7), (0, 0, 0, 255))
for x in range(2, 5):
    for y in range(2, 5):
        image.putpixel((x, y), (210, 45, 25, 255))
image.putpixel((3, 3), (15, 12, 10, 255))
masked = remove_black_matte(image)
assert masked.size == (3, 3)
assert masked.getpixel((1, 1))[:3] == (15, 12, 10)
assert masked.getpixel((0, 0))[:3] == (210, 45, 25)

# Connected green is cleared while dark wing/clothing detail remains.
green = Image.new('RGBA', (5, 5), (0, 255, 0, 255))
green.putpixel((2, 2), (18, 17, 15, 255))
green.putpixel((3, 2), (230, 120, 20, 255))
keyed = remove_green_matte(green)
assert keyed.size == (2, 1)
assert keyed.getpixel((0, 0))[:3] == (18, 17, 15)
assert keyed.getpixel((1, 0))[:3] == (230, 120, 20)
`], { stdio: 'pipe' });
});
