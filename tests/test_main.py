import sys
import tempfile
import types
import unittest
from pathlib import Path

# The decky module only exists inside Decky Loader.
sys.modules["decky"] = types.SimpleNamespace(DECKY_USER_HOME="/home/deck")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import main


class PathTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.game = self.root / "My Game" / "run me.sh"
        self.game.parent.mkdir()
        self.game.touch()

    def test_quoted_target_with_arguments(self):
        info = main.inspect(f'"{self.game}" --fullscreen')
        self.assertEqual(info["path"], str(self.game))
        self.assertTrue(info["is_file"])
        self.assertFalse(info["needs_quotes"])

    def test_unquoted_path_with_spaces_needs_quotes(self):
        info = main.inspect(str(self.game))
        self.assertTrue(info["is_file"])
        self.assertTrue(info["needs_quotes"])

    def test_unquoted_target_with_arguments(self):
        info = main.inspect("/bin/sh -c true")
        self.assertEqual(info["path"], "/bin/sh")
        self.assertTrue(info["is_file"])
        self.assertFalse(info["needs_quotes"])

    def test_bare_command_and_empty_value(self):
        self.assertTrue(main.inspect("sh")["is_file"])
        self.assertFalse(main.inspect("")["is_file"])

    def test_nearest_directory(self):
        missing = self.game.parent / "gone" / "file"
        self.assertEqual(main.nearest_directory(str(missing), "/home/deck"), str(self.game.parent))
        self.assertEqual(main.nearest_directory("/missing/file", "/home/deck"), "/home/deck")
        self.assertEqual(main.nearest_directory("flatpak", "/home/deck"), "/home/deck")


if __name__ == "__main__":
    unittest.main()
