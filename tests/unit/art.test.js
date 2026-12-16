import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { CLAUDIA_ART } from '../../src/generated/claudia-art.js';

test('running frames repeat run2 at run4 and retain the former run4 at run5', () => {
  assert.equal(CLAUDIA_ART.run4, CLAUDIA_ART.run2);
  assert.notEqual(CLAUDIA_ART.run5, CLAUDIA_ART.run4);
});

test('Claudia artwork preparation removes floor shadows without erasing coloured shoes', () => {
  execFileSync('python3', ['-B', '-c', `
import sys
sys.path.insert(0, 'scripts')
from PIL import Image
from prepare_art import RUNNING_FRAME_NAMES, remove_floor_shadow, remove_black_matte

assert RUNNING_FRAME_NAMES == ('run1', 'run4', 'run3', 'run2', 'run5', 'run6', 'run7', 'run8')

# Shadow-coloured pixels become transparent, but a red shoe and pixels outside
# the reviewed shadow rows stay intact through the matte-removal step.
image = Image.new('RGB', (5, 5), (0, 0, 0))
image.putpixel((2, 2), (198, 188, 180))
image.putpixel((3, 2), (210, 45, 25))
image.putpixel((1, 1), (198, 188, 180))
masked = remove_floor_shadow(image, 2, 3)
assert masked.getpixel((2, 2))[3] == 0
assert masked.getpixel((3, 2))[3] == 255
assert masked.getpixel((1, 1))[3] == 255
assert remove_black_matte(masked).getpixel((1, 1))[3] == 0
`], { stdio: 'pipe' });
});
