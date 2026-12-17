"""Checks the replacement character sheets and their background removal."""
import importlib.util
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts'))


def load_script(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / 'scripts' / f'{name}.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


art = load_script('prepare_art')
mum = load_script('prepare_mum')
teacher = load_script('prepare_teacher')
stork = load_script('prepare_stork')
countryside = load_script('prepare_countryside')


class ReplacementArtTests(unittest.TestCase):
    def test_claudia_source_poses_have_transparency_and_keep_colored_details(self):
        sheet = Image.open(art.SOURCE).convert('RGBA')
        self.assertEqual(sheet.size, (1146, 864))
        for name, bounds in art.POSES.items():
            with self.subTest(pose=name):
                pose = art.remove_black_matte(sheet.crop(bounds))
                self.assertIsNotNone(pose.getchannel('A').getextrema())
                self.assertLess(pose.getchannel('A').getextrema()[0], 255)
                self.assertGreater(pose.getchannel('A').getextrema()[1], 0)

    def test_mum_crops_are_inside_the_replacement_sheet(self):
        sheet = Image.open(mum.SOURCE).convert('RGBA')
        self.assertEqual(sheet.size, mum.SHEET_SIZE)
        for left, right in mum.BOUNDS:
            frame = mum.keep_pose_components(mum.remove_green_spill_edges(mum.remove_green_matte(
                sheet.crop((left, 440, right, 635)), edge_connected_only=False,
            )))
            self.assertGreater(frame.width, 100)
            self.assertGreater(frame.height, 145, 'running frame must retain legs below the torso')
        jump = mum.keep_pose_components(mum.remove_green_spill_edges(
            mum.remove_green_matte(sheet.crop(mum.JUMP_BOUNDS), edge_connected_only=False),
        ))
        self.assertGreater(jump.width, 100)
        self.assertGreater(jump.height, 180, 'jump frame must retain the separated legs and shoes')
        # All four running poses have multiple substantive connected pieces
        # after matte removal; do not collapse them to the torso alone.
        for left, right in mum.BOUNDS:
            raw = mum.remove_green_spill_edges(mum.remove_green_matte(
                sheet.crop((left, 440, right, 635)), edge_connected_only=False,
            ))
            kept = mum.keep_pose_components(raw)
            self.assertGreater(kept.height, raw.height - 10)
            pixels = raw.load()
            for y in range(raw.height):
                for x in range(raw.width):
                    r, g, b, alpha = pixels[x, y]
                    self.assertFalse(alpha and g > 80 and g > r * 1.18 and g > b * 1.18,
                                     'green-screen pixel remains inside the crop')
                    if alpha and any(
                        0 <= x + dx < raw.width and 0 <= y + dy < raw.height
                        and pixels[x + dx, y + dy][3] == 0
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                    ):
                        self.assertFalse(g > max(r, b) + 4 and g > max(r, b) * 1.18,
                                         'green-screen fringe remains on the sprite edge')

        for path in (mum.OUT, mum.JUMP_OUT):
            generated = Image.open(path).convert('RGBA')
            pixels = generated.getdata()
            self.assertFalse(any(
                alpha and green > 35 and green > red * 1.18 and green > blue * 1.18
                for red, green, blue, alpha in pixels
            ), f'green-screen pixels remain after scaling in {path.name}')

    def test_teacher_and_stork_green_screen_is_removed(self):
        sheet = Image.open(teacher.SOURCE).convert('RGBA')
        self.assertEqual(sheet.size, (1146, 864))
        for left, right in teacher.BOUNDS:
            frame = teacher.largest_component(teacher.clean_teacher_frame(sheet.crop((left, 440, right, 635))))
            self.assertGreater(frame.width, 90)
            self.assertGreater(frame.height, 100)

        generated = Image.open(teacher.OUT).convert('RGBA')
        for index in range(len(teacher.BOUNDS)):
            pixels = generated.crop((index * teacher.FRAME_WIDTH, 0,
                                     (index + 1) * teacher.FRAME_WIDTH, teacher.FRAME_HEIGHT)).getdata()
            self.assertFalse(any(
                alpha and green > 80 and green > red * 1.18 and green > blue * 1.18
                for red, green, blue, alpha in pixels
            ), f'green-screen spill remains in Teacher running frame {index}')

        wave = Image.open(teacher.WAVE_OUT).convert('RGBA')
        self.assertGreater(wave.width, 200)
        self.assertGreater(wave.height, 150)
        self.assertFalse(any(
            alpha and green > 80 and green > red * 1.18 and green > blue * 1.18
            for red, green, blue, alpha in wave.getdata()
        ), 'green-screen spill remains in Teacher wave pose')

        birds = Image.open(stork.SOURCE).convert('RGBA')
        self.assertEqual(birds.size, stork.SHEET_SIZE)
        self.assertEqual(len(stork.FRAME_BOUNDS), 8)
        for bounds in stork.FRAME_BOUNDS:
            frame = art.remove_green_matte(birds.crop(bounds))
            self.assertLess(frame.getchannel('A').getextrema()[0], 255)
            self.assertGreater(frame.getchannel('A').getextrema()[1], 0)

    def test_hunter_png_green_screen_is_removed_from_all_running_frames(self):
        sheet = Image.open(ROOT / 'img' / 'Hunter.png').convert('RGBA')
        self.assertEqual(sheet.size, (2288, 1088))
        bounds = [(index * 286, 310, (index + 1) * 286, 760) for index in range(8)]
        generated = countryside.extract_frame_sheet(
            'Hunter.png', bounds, (112, 116), matte_remover=countryside.remove_hunter_green_matte,
        )
        self.assertEqual(generated.size, (112 * 8, 116))
        for index, rect in enumerate(bounds):
            with self.subTest(frame=rect[0] // 286 + 1):
                source_frame = countryside.largest_component(countryside.remove_hunter_green_matte(sheet.crop(rect)))
                self.assertGreater(source_frame.width, 120)
                self.assertGreater(source_frame.height, 170)
                self.assertLess(source_frame.getchannel('A').getextrema()[0], 255)
                self.assertGreater(source_frame.getchannel('A').getextrema()[1], 0)
                pixels = generated.crop((index * 112, 0, (index + 1) * 112, 116)).getdata()
                self.assertTrue(any(alpha > 0 for _, _, _, alpha in pixels))
                self.assertFalse(any(alpha > 0 and green > 240 and red < 20 and blue < 20
                                     for red, green, blue, alpha in pixels))

    def test_hunter_pipeline_uses_green_matte_removal(self):
        with patch.object(countryside, 'GENERATED', ROOT / 'src/generated'):
            countryside.frame_sheet(
                'Hunter.png', 'hunter-running.png',
                [(index * 286, 310, (index + 1) * 286, 760) for index in range(8)],
                (112, 116), matte_remover=countryside.remove_hunter_green_matte,
            )
        generated = Image.open(ROOT / 'src/generated/hunter-running.png').convert('RGBA')
        self.assertEqual(generated.size, (112 * 8, 116))
        for index in range(8):
            with self.subTest(frame=index + 1):
                frame = generated.crop((index * 112, 0, (index + 1) * 112, 116))
                pixels = frame.getdata()
                self.assertTrue(any(alpha > 0 for _, _, _, alpha in pixels))
                self.assertFalse(any(alpha > 0 and green > 240 and red < 20 and blue < 20
                                     for red, green, blue, alpha in pixels))


if __name__ == '__main__':
    unittest.main()
