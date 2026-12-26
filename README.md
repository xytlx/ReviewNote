# LXLineMemo

Draft review notes for lines outside a pull request diff.

[**Download LXLineMemo.html**](https://github.com/xytlx/LXLineMemo/releases/latest/download/LXLineMemo.html) · [All downloads](https://github.com/xytlx/LXLineMemo/releases/latest) · [Chinese guide](README.zh-CN.md)

![The LXLineMemo workspace using demonstration data](docs/preview.png)

## Getting started

Save **LXLineMemo.html** and open it in a recent desktop version of Edge or Chrome. The source ZIP is for developers. The interface starts in English. Switch to Simplified Chinese in the app. If local preference storage is unavailable, the switch works for the current session.

1. Open a file at the revision you plan to review. Press **Y** on GitHub to obtain a URL containing the full commit ID. Copy a link to the file or a line range. The example uses fictional links.
2. Paste the link or choose **Local file or manual**. If using a local file, supply its full repository path and check that the file matches the revision. Write a note and choose **Add to draft**.
3. Edit or reorder notes. **Save draft** downloads JSON for later use. **Export .md** or **Copy Markdown** produces a regular comment. Review sensitive text and links before posting.

Drafts contain file locations and notes in plain text. The file picker is used only to select lines. The app makes no GitHub requests and posts nothing. It checks link syntax locally. Check the actual revision, paths and line numbers yourself.

## Verification and support

The latest release provides the downloadable files and SHA256SUMS.txt. Keep the old version and export important data before upgrading. Check the new copy before retiring the previous one. For bug reports, include a small synthetic example and the app version. Never post private files or credentials.

[Build and test](docs/verification.md) · [Release notes](CHANGELOG.md) · [Rights and credits](RIGHTS.md) · [MIT license](LICENSE)
