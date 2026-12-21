"""Build a portable release from an explicit source list. Does not upload."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse
import subprocess
import sys

sys.dont_write_bytecode = True
from verify_release import FILES, HTML, MANIFEST, ROOT, SOURCE, TARGET, verify


def build(folder):
    if folder.is_symlink() or (folder.exists() and any(folder.iterdir())):
        raise SystemExit("Choose an empty output folder. Existing files are never replaced.")
    subprocess.run(["node", "scripts/build.mjs", "--check"], cwd=ROOT, check=True)
    subprocess.run(["node", "--test", "test/core.test.mjs"], cwd=ROOT, check=True)
    payload = {}
    for name in FILES:
        src = ROOT / name
        if src.is_symlink() or not src.resolve().is_relative_to(ROOT):
            raise SystemExit("Refusing a source outside the repository: " + name)
        payload[name] = src.read_bytes()
    folder.mkdir(parents=True, exist_ok=True)
    with (folder / HTML).open("xb") as out:
        out.write(payload[HTML])
    with ZipFile(folder / SOURCE, "x") as archive:
        for name, data in payload.items():
            entry = ZipInfo("XytlxLineMemo/" + name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with (folder / MANIFEST).open("x", encoding="utf-8", newline="\n") as out:
        for name in (HTML, SOURCE):
            out.write(sha256((folder / name).read_bytes()).hexdigest() + "  " + name + "\n")
    verify(folder)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path, nargs="?", default=TARGET)
    build(parser.parse_args().folder)
