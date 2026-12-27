"""Build the ZIP file that Decky Loader installs."""

import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FOLDER = "decky-shortcut-editor"
FILES = ["dist/index.js", "main.py", "package.json", "plugin.json", "README.md", "LICENSE"]

version = json.loads((ROOT / "package.json").read_text())["version"]
target = ROOT / "out" / f"{FOLDER}-{version}.zip"
target.parent.mkdir(exist_ok=True)

with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
    for name in FILES:
        archive.write(ROOT / name, f"{FOLDER}/{name}")

print(target)
