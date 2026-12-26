const lxKey='LXLineMemo.language';
function firstLanguage() {
  try { return localStorage.getItem(lxKey)==='zh-CN'?'zh-CN':'en' } catch { return 'en' }
}
function rememberLanguage(code) {
  try { localStorage.setItem(lxKey,code) } catch { /* Storage is optional, including for local files. */ }
}
function updateSwitch(english) {
  document.documentElement.lang=english?'en':'zh-CN';
  document.getElementById('en').setAttribute('aria-pressed',String(english));
  document.getElementById('zh').setAttribute('aria-pressed',String(!english));
  document.querySelector('.lx-languages').setAttribute('aria-label',english?'Language':'语言');
}

// Bind only the initial page copy. User text, imported files and generated results are never traversed.
const lxPage={
  "LXLineMemo · GitHub 漏改文件批注助手": "LXLineMemo · Review notes",
  "请用启用了 JavaScript 的现代浏览器打开 LXLineMemo.html。": "Open LXLineMemo.html in a modern browser with JavaScript enabled.",
  "跳到批注编辑区": "Skip to note editor",
  "GitHub 审阅助手": "GitHub reviews",
  "离线运行": "Offline",
  "草稿文件与帮助": "Drafts and help",
  "从 JSON 文件继续编辑": "Continue from a saved JSON file",
  "导入草稿": "Import draft",
  "选择 JSON 草稿": "Select a JSON draft",
  "下载可继续编辑的 JSON 文件": "Download editable JSON",
  "保存草稿": "Save draft",
  "使用帮助": "Help",
  "漏改文件批注": "Review notes",
  "标出这次改动遗漏的文件和行号，合成一条可粘贴到 GitHub 的审阅意见。": "Point to overlooked files and lines. Combine notes into one comment for GitHub.",
  "试用示例": "Load example",
  "新建草稿": "New draft",
  "新增批注": "Add a note",
  "重置": "Reset",
  "定位文件的方式": "Locate a file",
  "粘贴链接": "Paste link",
  "本地选行 / 手填": "Local file or manual",
  "GitHub 文件链接": "GitHub file link",
  "怎样获取固定链接？": "How do I get a permalink?",
  "https://github.com/所有者/仓库/blob/提交号/文件名#L12-L18": "https://github.com/owner/repository/blob/commit/file#L12-L18",
  "在 GitHub 文件页按": "On a GitHub file page press",
  "固定版本，再复制地址。可省略行号。": "to pin the version, then copy the URL. Lines are optional.",
  "仓库": "Repository",
  "所有者/仓库名，或粘贴仓库主页链接": "owner/repository or a repository URL",
  "完整提交号": "Full commit ID",
  "40 位提交号，或粘贴 GitHub 提交链接": "40 characters or a GitHub commit URL",
  "选择本地文件": "Choose local file",
  "打开本地文本文件": "Open local text file",
  "本地文件编码": "Text encoding",
  "自动 · UTF-8 / BOM": "Auto · UTF-8 / BOM",
  "可选，限 2 MiB 以内的文本。文件内容只用于选行，不随草稿导出。": "Optional text file, up to 2 MiB. Used to select lines. Its contents stay out of the draft.",
  "移除文件": "Remove file",
  "点一行选单行，再点另一行选范围。也可用 ↑ ↓ 移动，按回车选行。": "Select a line, then a second for a range. Use the arrow keys and Enter for keyboard selection.",
  "本地文件行号": "Local file lines",
  "上一页": "Previous",
  "下一页": "Next",
  "仓库内路径": "Path in repository",
  "例如 docs/使用说明.md": "e.g. docs/guide.md",
  "请补全文件夹名，核对本地内容与提交版本一致。用原始文件名，空格直接填写。": "Include the folder. Verify that the file matches the commit. Keep spaces in the name.",
  "起始行": "Start line",
  "可选": "Optional",
  "结束行": "End line",
  "单行留空": "Blank for one line",
  "清除行号": "Clear range",
  "行号都留空时，将指向整个文件。": "Leave both blank for a link to the whole file.",
  "漏改原因": "What was missed?",
  "例如，接口参数改名后，使用文档还保留着旧名称。": "For example, the guide still uses the old parameter name.",
  "修改建议": "Suggested change",
  "选填": "Optional",
  "例如，同步更新示例中的参数，并补充默认值。": "Update the example and include the new default.",
  "加入草稿": "Add to draft",
  "审阅草稿": "Review draft",
  "草稿视图": "Draft view",
  "预览": "Preview",
  "撤销删除": "Undo deletion",
  "还没有批注": "No notes yet",
  "粘贴文件链接，写下漏改原因。": "Paste a file link and explain what needs attention.",
  "加入草稿后，可在这里调整顺序和内容。": "Add a note here to edit it or change its order.",
  "Markdown 源码": "Markdown source",
  "导出 .md": "Export .md",
  "复制 Markdown": "Copy Markdown",
  "只生成普通评论草稿，不会自动发送或创建行内审阅线程。": "Only a comment draft. You choose when and where to post it.",
  "本页不自动保存。关闭前请用“保存草稿”下载 JSON 文件。": "No autosave. Save a JSON draft before closing.",
  "关闭帮助": "Close help",
  "在 GitHub 打开这次审阅对应版本的文件。分支上的内容会变，直接复制地址可能让行号错位。": "Open the file at the version being reviewed. Branch contents can change and shift line numbers.",
  "按": "Press",
  "，看地址里的": ". Check for a 40-character commit ID after",
  "后是否变成 40 位提交号。如果快捷键无效，在行号旁的菜单选": ". If the shortcut fails, use the menu beside a line number and select",
  "点击行号可选一行，按住": "Click a line number. To select a range hold",
  "再点末行可选一段。复制地址或使用": "and click the last line. Copy the address or choose",
  "。Markdown 文件先切到源码视图。": ". For Markdown, switch to source view first.",
  "本地选行与核对": "Verify a local selection",
  "可粘贴仓库主页和提交链接，选择同一版本的文本文件。浏览器只提供文件名，需自行补全仓库内的目录。离线只检查格式，无法确认仓库、提交、文件和行号是否真实匹配。": "Paste the repository and commit URLs. Choose the matching file and complete its path. The offline check verifies formatting only. Verify the repository, commit, path and lines yourself.",
  "怎样交给对方？": "How do I share my review?",
  "逐条加入草稿，复制 Markdown 后粘贴到 GitHub 的普通评论框。请在 GitHub 预览，检查链接、提及和敏感信息，再自行决定是否发送。批注按普通文本处理，本站不连接 GitHub，不需要令牌。": "Copy the Markdown into a regular comment. Preview links, mentions and sensitive text on GitHub before posting. The app needs no connection or token.",
  "“保存草稿”下载可再次导入的 JSON，包含路径、提交号和批注，不包含本地文件内容。“导出 .md”适合阅读或粘贴。两种文件均为明文。": "Save draft downloads editable JSON containing paths, commit IDs and notes. Local file contents are excluded. Export .md produces a readable comment. Both formats are plain text.",
  "知道了": "Got it",
  "替换当前草稿？": "Replace this draft?",
  "取消": "Cancel",
  "确认替换": "Replace draft",
  "请手动复制": "Copy manually",
  "浏览器限制了自动复制。已选中全文，请按 Ctrl+C（Mac 用 ⌘C），或长按后选择复制。": "Automatic copy was blocked. Press Ctrl+C or Command+C to copy the selected text.",
  "待复制的 Markdown": "Markdown to copy",
  "关闭": "Close",
  "示例草稿 · 链接和批注均为虚构内容。点“新建草稿”开始自己的审阅。": "Practice draft with fictional links and notes. Select New draft to start your review."
};
let lxEnglish=typeof document!=='undefined' && firstLanguage()==='en';
export function lx(english,chinese) { return lxEnglish?english:chinese }
export function lxInstall(onChange) {
  const setters=[];
  function bind(value,put) {
    const key=value.trim();
    if (!Object.hasOwn(lxPage,key)) return;
    const target=value.replace(key,()=>lxPage[key]);
    setters.push(()=>put(lx(target,value)));
  }
  const tree=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
  let node;
  while ((node=tree.nextNode())) {
    const ref=node;
    if (!ref.parentElement.closest('svg,script,style,code,pre,textarea,[contenteditable],.lx-languages'))
      bind(ref.data,v=>ref.data=v);
  }
  for (const el of document.querySelectorAll('[title],[aria-label],[placeholder],[alt],[label],[aria-description],[data-tip],[data-title]')) {
    for(const key of ['title','aria-label','placeholder','alt','label','aria-description','data-tip','data-title']) {
      if (el.hasAttribute(key)) bind(el.getAttribute(key),v=>el.setAttribute(key,v));
    }
  }
  function apply() {
    updateSwitch(lxEnglish);
    for(const set of setters) set();
  }
  apply();
  for (const id of ['en','zh']) {
    document.getElementById(id).addEventListener('click',()=>{
      if (lxEnglish===(id==='en')) return;
      lxEnglish=id==='en';
      rememberLanguage(lx('en','zh-CN'));
      apply();
      onChange();
    });
  }
}
