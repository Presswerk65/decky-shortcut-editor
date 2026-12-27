import os
import shutil

import decky


def split_target(value: str) -> tuple[str, bool]:
    """Return the path inside a Steam target value and whether it needs quoting.

    A target may be quoted, and may be followed by arguments.
    """
    value = value.strip()
    if value.startswith('"'):
        return value[1:].split('"', 1)[0], False
    if os.path.exists(value):
        # An unquoted path with spaces would be cut at the first space.
        return value, any(char.isspace() for char in value)
    parts = value.split(None, 1)
    return (parts[0] if parts else ""), False


def inspect(value: str) -> dict:
    path, needs_quotes = split_target(value)
    # Bare command names such as "flatpak" are looked up in PATH.
    resolved = path if "/" in path else (shutil.which(path) or path)
    return {
        "path": path,
        "is_file": os.path.isfile(resolved),
        "is_dir": os.path.isdir(resolved),
        "needs_quotes": needs_quotes,
    }


def nearest_directory(path: str, fallback: str) -> str:
    """Return the closest existing directory at or above path."""
    if not os.path.isabs(path):
        return fallback
    current = os.path.normpath(path)
    while not os.path.isdir(current):
        current = os.path.dirname(current)
    # Starting at the file system root is less useful than the home directory.
    return fallback if current == "/" else current


class Plugin:
    async def inspect_path(self, value: str) -> dict:
        return inspect(value)

    async def browse_start(self, value: str) -> str:
        path, _ = split_target(value)
        return nearest_directory(path, decky.DECKY_USER_HOME)

    async def _main(self):
        decky.logger.info("Shortcut Editor loaded")

    async def _unload(self):
        decky.logger.info("Shortcut Editor unloaded")
