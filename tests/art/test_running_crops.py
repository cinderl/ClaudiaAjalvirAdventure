"""Regression checks for the hand-reviewed running-sheet crop boundaries."""
import importlib.util
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('prepare_art', ROOT / 'scripts/prepare_art.py')
art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(art)


class RunningCropTests(unittest.TestCase):
    def test_frame_boundaries_are_in_empty_gaps(self):
        sheet = Image.open(art.RUNNING_SOURCE).convert('RGB')
        self.assertEqual(sheet.size, art.RUNNING_SHEET_SIZE)
        self.assertEqual(len(art.RUNNING_BOUNDARIES), 9)
        for boundary in art.RUNNING_BOUNDARIES[1:-1]:
            with self.subTest(boundary=boundary):
                # JPEG noise is dark; bright pixels near a cut indicate a pose
                # has been clipped or its neighbor included in another frame.
                region = sheet.crop((boundary - 3, 0, boundary + 3, sheet.height))
                self.assertFalse(any(max(pixel) >= 63 for pixel in region.getdata()))

    def test_each_frame_contains_a_complete_pose(self):
        sheet = Image.open(art.RUNNING_SOURCE)
        for index, (left, right) in enumerate(zip(art.RUNNING_BOUNDARIES, art.RUNNING_BOUNDARIES[1:]), 1):
            with self.subTest(frame=index):
                frame = art.remove_black_matte(sheet.crop((left, 0, right, sheet.height)))
                self.assertGreater(frame.width, 190)
                self.assertGreater(frame.height, 250)


if __name__ == '__main__':
    unittest.main()
