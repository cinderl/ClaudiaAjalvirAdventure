"""Checks the patio's extracted artwork and Dad's green-screen removal."""
import sys
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
from prepare_art import remove_green_matte, remove_black_matte
from prepare_patio import DAD_BOUNDS, DAD_WAVE_BOUNDS, PLATFORM_BOUNDS, clean_dad_frame, create_panorama


class PatioArtTests(unittest.TestCase):
    def test_panorama_preserves_the_original_and_joins_without_a_cut(self):
        background = Image.open(ROOT / 'img/HomePatio.png').convert('RGB')
        panorama = create_panorama(background)
        panel_width = 1344
        self.assertEqual(panorama.size, (panel_width * 3, 675))
        self.assertEqual(panorama.crop((panel_width, 0, panel_width * 2, 675)).tobytes(),
                         background.crop((0, 0, panel_width, 675)).tobytes())
        for join in (panel_width, panel_width * 2):
            self.assertEqual(panorama.crop((join - 1, 0, join, 675)).tobytes(),
                             panorama.crop((join, 0, join + 1, 675)).tobytes())

    def test_dad_running_frames_keep_their_bodies_without_the_green_screen(self):
        sheet = Image.open(ROOT / 'img/Dad.png').convert('RGBA')
        for left, right in DAD_BOUNDS:
            frame = clean_dad_frame(sheet.crop((left, 440, right, 635)))
            self.assertGreater(frame.width, 90)
            self.assertGreater(frame.height, 120)
            self.assertEqual(frame.getchannel('A').getextrema(), (0, 255))

        generated = Image.open(ROOT / 'src/generated/dad-running.png').convert('RGBA')
        for index in range(4):
            pixels = generated.crop((index * 100, 0, (index + 1) * 100, 138)).getdata()
            self.assertFalse(any(
                alpha and green > 80 and green > red * 1.18 and green > blue * 1.18
                for red, green, blue, alpha in pixels
            ), f'green-screen spill remains in Dad running frame {index}')

        wave = clean_dad_frame(sheet.crop(DAD_WAVE_BOUNDS))
        self.assertGreater(wave.width, 100)
        self.assertGreater(wave.height, 150)

    def test_platforms_are_transparent_and_nonempty(self):
        sheet = Image.open(ROOT / 'img/HomePatioPlatforms.png').convert('RGB')
        for bounds in PLATFORM_BOUNDS:
            frame = remove_black_matte(sheet.crop(bounds))
            self.assertGreater(frame.width, 200)
            self.assertEqual(frame.getchannel('A').getextrema(), (0, 255))


if __name__ == '__main__':
    unittest.main()
