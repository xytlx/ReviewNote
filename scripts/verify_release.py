"""Read-only acceptance checks for the actual delivery directory. Python 3.10+."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import argparse
import json
import stat

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / "package.json").read_text("utf-8"))["version"]
TARGET = ROOT.parent / ("XytlxLineMemo-" + VERSION)
HTML = "XytlxLineMemo.html"
SOURCE = "XytlxLineMemo-Source.zip"
MANIFEST = "SHA256SUMS.txt"
FILES = (
    ".gitattributes", ".gitignore", "README.md", "LICENSE", "CHANGELOG.md",
    "package.json", HTML, "src/index.html", "src/style.css", "src/core.mjs",
    "src/ui.js", "scripts/build.mjs", "scripts/browser.cjs", "scripts/release.py",
    "scripts/verify_release.py", "test/core.test.mjs", "test/migration.test.mjs", "RIGHTS.md", "docs/TESTING.md"
)


def check(condition, label):
    if not condition:
        raise ValueError(label)


def verify(folder):
    check(folder.is_dir() and not folder.is_symlink(), "Missing or linked release directory")
    check({p.name for p in folder.iterdir()} == {HTML, SOURCE, MANIFEST}, "Unexpected release file set")
    for p in folder.iterdir():
        check(p.is_file() and not p.is_symlink(), "Unexpected folder or symlink")
    records = (folder / MANIFEST).read_text("utf-8").splitlines()
    check(len(records) == 2, "Expected two checksums")
    for name in (HTML, SOURCE):
        digest = sha256((folder / name).read_bytes()).hexdigest()
        check(f"{digest}  {name}" in records, f"Digest mismatch for {name}")
    with ZipFile(folder / SOURCE) as z:
        names = z.namelist()
        check(len(names) == len(set(n.casefold() for n in names)), "Duplicate or case collision")
        check(set(names) == {"XytlxLineMemo/" + f for f in FILES}, "Unsafe or unexpected archive paths")
        check(z.testzip() is None, "Corrupt archive")
        for info in z.infolist():
            check(not stat.S_ISLNK(info.external_attr >> 16), "Symlink in ZIP")
            rel = info.filename.removeprefix("XytlxLineMemo/")
            check(z.read(info) == (ROOT / rel).read_bytes(), "Source mismatch: " + rel)
        html = z.read("XytlxLineMemo/" + HTML)
        check(html == (folder / HTML).read_bytes(), "Standalone and archived HTML differ")
        check(("XytlxLineMemo v" + VERSION).encode() in html, "Version mismatch")
    print(f"Verified {VERSION}: 2 checksums, {len(names)} archive files, same portable HTML")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path, nargs="?", default=TARGET)
    verify(parser.parse_args().folder)
