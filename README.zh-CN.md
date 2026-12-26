# LXLineMemo · 漏改文件批注

新版首次启动显示英文。选择「简体中文」即可切换，重新打开时会尝试沿用上次的选择。

[English](README.md) · [下载 0.2.0](https://github.com/xytlx/LXLineMemo/releases/tag/v0.2.0) · [验证记录](docs/verification.md)

> [权利与来源](RIGHTS.md) · [下载最新版](https://github.com/xytlx/LXLineMemo/releases/latest)　原项目名为 ReviewNote，0.1.1 版名为 XytlxLineMemo，自 0.1.2 起改用 LXLineMemo。保留原有版权署名和历史版本以便追溯。可继续导入旧版 JSON 草稿。


审阅合并请求（PR）时，如果本次改动遗漏了其他文件，可以在这里记下具体位置和原因。LXLineMemo 将所有批注合成一条带复选框、文件链接和行号的 Markdown 草稿。工具在本机离线运行，不读取 GitHub 账号，不索取令牌，不发送评论，不改仓库，也不会创建 GitHub 原生审阅线程。

## 第一次使用

1. 双击 **LXLineMemo.html**。若系统用文本编辑器打开，请右键选择“打开方式”，选 Edge 或 Chrome。只需这个文件，可单独移动。
2. 点 **试用示例**，查看两处模拟批注，试着调整顺序或编辑内容。
3. 点 **复制 Markdown**，在自己的文本编辑器里查看。浏览器限制复制时，页面会选中全文，按 Ctrl+C 即可。试用后点 **新建草稿**。

## 写自己的审阅意见

**有文件链接时**，先在 GitHub 打开这次审阅所用版本的文件。按 `Y`，确认地址中 `/blob/` 后变成完整的 40 位提交号。点一行的行号即可选中单行，按住 Shift 再点末行可选一个范围。复制浏览器地址，或从行号旁的菜单选 **Copy permalink**。Markdown 文件请先切到源码视图。参见 GitHub 的[固定文件链接说明](https://docs.github.com/en/repositories/working-with-files/using-files/getting-permanent-links-to-files)和[代码片段选行说明](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-a-permanent-link-to-a-code-snippet)。

粘贴以下虚构样本即可查看识别结果。两条示例批注只用于演练，未对项目实际问题作出判断。

```text
https://github.com/example-workspace/review-guide/blob/0123456789abcdef0123456789abcdef01234567/README.md?plain=1#L5-L8
```

**有本地文件时**，点“本地选行 / 手填”。可在“完整提交号”里直接粘贴 GitHub 提交页链接，空白的仓库栏会自动填入。也可分别填写 `所有者/仓库名` 和完整提交号。选择同一版本的本地文本文件，点第一行，再点最后一行。只点一次选单行，第三次点击重新选。键盘可用 ↑ ↓ 和回车。文件内容只供定位。

**务必核对目录。** 浏览器只给出文件名。若文件在子目录中，请补全仓库内路径，例如 `docs/中文 说明.md`，无需把空格改成 `%20`。也可完全手填路径和行号。起止行都留空表示整个文件。

写下漏改原因，可选填修改建议。点 **加入草稿** 后才能导出。编辑时点 **保存修改** 生效。预览中用箭头调整顺序，删除后点 **撤销删除** 可逐条恢复，最多保留最近 60 条删除记录。替换或关闭草稿会清除撤销记录。粘贴到 GitHub 普通评论框后，先在 GitHub 预览并确认收件范围、路径、链接和敏感内容，再自行决定是否发送。

## 关闭页面前

| 操作 | 得到什么 |
| --- | --- |
| 保存草稿 | 下载 `LXLineMemo.lxlinememo.json`，含已加入的路径、提交号、行号、原因和建议。下次点“导入草稿”继续。 |
| 导入草稿 | 先校验整个 JSON，再提示是否替换现有内容。不会合并。格式不对时保留原草稿。 |
| 导出 .md | 下载 `LXLineMemo.md`，与“复制 Markdown”的文本一致。Markdown 不用于重新导入。 |

页面不自动存盘。请在浏览器下载记录中确认文件确实已保存，重名处理由浏览器决定。下载内容是明文，妥善保管。未加入的输入、本地源文件内容、撤销历史均不写入 JSON。工具不主动读取剪贴板，不使用远程资源、统计服务或浏览器数据库。点击复制或保存后，系统剪贴板和下载记录由操作系统及浏览器管理。

## 支持范围与已知限制

- 只接收 HTTPS 的 github.com 文件地址、仓库主页和提交页。文件链接需含完整 40 位十六进制提交号，支持无行号、`#L8`、`#L8-L12`，查询参数仅支持 `?plain=1`。链接指向 Markdown 行时自动加此参数。拒绝普通分支名、标签、短提交号、PR 差异页和其他域名。
- 离线只核对语法，不查询仓库权限、提交是否存在、是否属于该 PR、路径是否匹配或远端行数。即使文本符合 40 位格式也需自行核对。链接中的中文、空格和特殊字符按 UTF-8 逐段处理，手填相对路径中的反斜线视为目录分隔符。暂不支持带控制字符、字面反斜线或仅由空白组成的路径。
- 本地文本限 2 MiB 和 20,000 行，每页 200 行。默认 UTF-8，可识别有 BOM 的 UTF-16，也可切换 GB18030 / GBK 或 UTF-16 字节序。二进制检测是启发式检查。遇到乱码请重新选编码，核对后再选行。超限时可改为手填。
- 每份草稿最多 60 处，路径上限 1,024、原因和建议各 2,000 个 UTF-16 代码单元。导入只支持不超过 4 MiB 的 UTF-8 LXLineMemo JSON 第 1 版。批注作为普通文本转义，预览用于检查内容和顺序。GitHub 的渲染、自动链接和评论长度限制以实际页面为准，超长评论请拆分。
- 在 Windows x64 的 Edge 和 Chrome 进行过离线自动化测试。其他系统、移动端真机、读屏器及 GitHub 线上发送未实测。详见[验收记录](docs/TESTING.md)。

## 本地发行与开发

发布目录含单文件应用 `LXLineMemo.html`、开发者源码 `LXLineMemo-Source.zip` 和完整性清单 `SHA256SUMS.txt`。ZIP 解压后也能直接打开其中的 HTML。无需安装应用、扩展或本地服务器。升级时先保存 JSON，另存新版 HTML 后再导入。若需回退，保留旧 HTML 和未经新版修改的 JSON。

开发需要 Node.js 20 或更高版本。核心、构建和单元测试仅用内置模块。以下命令从源码根目录执行。

```sh
node --test test/core.test.mjs
node scripts/build.mjs
node scripts/build.mjs --check
node scripts/browser.cjs LXLineMemo.html
python scripts/release.py
python scripts/verify_release.py
```

浏览器测试另需本地可用的 Playwright 和 Edge，可通过环境变量 `BROWSER_CHANNEL=chrome` 指定 Chrome。测试使用独立、离线的无头浏览器，输出写入 `.qa/`。不会向系统剪贴板写入。打包与核验使用 Python 3.10+ 标准库，可指定空输出目录，否则默认使用同级 `LXLineMemo-0.1.2`。打包脚本拒绝覆盖非空目录。SHA-256 只能核对文件与清单是否一致，不能证明发布者身份。

- `src/core.mjs` 负责地址校验、文本解码、Markdown 和草稿格式。
- `src/index.html`、`src/style.css`、`src/ui.js` 负责界面。修改这些源文件后重新构建，请勿单独编辑生成的 HTML。
- [变更日志](CHANGELOG.md) · [MIT 许可证](LICENSE)

界面图标和示意插画为本项目绘制的内联 SVG，使用系统字体。发行文件没有捆绑第三方运行库、字体、源代码或浏览器。Playwright（Apache-2.0）仅用于开发测试，另行提供。GitHub 名称用于说明兼容对象，本项目独立开发。需求背景见 [GitHub Community #9099](https://github.com/orgs/community/discussions/9099)。
