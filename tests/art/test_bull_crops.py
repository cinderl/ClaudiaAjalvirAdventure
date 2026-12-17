import sys
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))
from prepare_art import remove_black_matte
from prepare_bull import BOUNDS, FRAME_HEIGHT, FRAME_SCALE, FRAME_WIDTH, SHEET_SIZE, largest_component


class BullSpritesheetTest(unittest.TestCase):
    def test_source_and_crops(self):
        sheet = Image.open(ROOT / 'img' / 'bull.jpg').convert('RGB')
        self.assertEqual(sheet.size, SHEET_SIZE)
        for left, right in BOUNDS:
            frame = largest_component(remove_black_matte(sheet.crop((left, 280, right, 451))))
            self.assertGreater(frame.width, 150)
            self.assertGreater(frame.height, 130)
            self.assertLessEqual(round(frame.width * FRAME_SCALE), FRAME_WIDTH)
            self.assertLessEqual(round(frame.height * FRAME_SCALE), FRAME_HEIGHT)

    def test_generated_sheet_has_eight_transparent_frames(self):
        sheet = Image.open(ROOT / 'src/generated/bull-running.png').convert('RGBA')
        self.assertEqual(sheet.size, (8 * FRAME_WIDTH, FRAME_HEIGHT))
        for index in range(8):
            frame = sheet.crop((index * FRAME_WIDTH, 0, (index + 1) * FRAME_WIDTH, FRAME_HEIGHT))
            self.assertEqual(frame.getpixel((0, 0))[3], 0)
            self.assertGreater(frame.getchannel('A').getbbox()[2] - frame.getchannel('A').getbbox()[0], 75)


if __name__ == '__main__':
    unittest.main()
