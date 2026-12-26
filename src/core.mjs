import {lx} from './locale.js';
export const FILE_LIMIT = 2 * 1024 * 1024;
export const DRAFT_LIMIT = 4 * 1024 * 1024;
export const MAX_ITEMS = 60;
const control = /[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u;
const shaHint =()=> lx("Use a full 40-character commit ID. Press Y on the GitHub file page and copy the address. Offline checks cannot resolve branches, tags or short IDs.","需要完整的 40 位提交号。请回到 GitHub 文件页，按 Y 后重新复制链接。分支、标签和短提交号无法在离线时确认。");

function requireValue(ok, message, field) {
  if (!ok) throw Object.assign(new Error(message), {field});
}

function repository(raw) {
  const name = raw.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,'').replace(/\.git$/i,'');
  requireValue(/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?\/[a-z\d._-]{1,100}$/i.test(name)
    && !/\/\.{1,2}$/.test(name), lx("Enter owner/repository or a GitHub repository URL.","请填入“所有者/仓库名”或完整的 GitHub 仓库主页链接。"),'repo');
  return name;
}

const commitURL = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/commit\/([a-f\d]{40})\/?$/i;
export function inferRepo(raw) {
  const slug = commitURL.exec(raw.trim())?.[1];
  if(!slug) return '';
  try { return repository(slug)===slug ? slug : ''; } catch { return ''; }
}

function commit(raw, repo) {
  const text = raw.trim();
  const match = commitURL.exec(text);
  if (match) requireValue(match[1].toLowerCase() === repo.toLowerCase(), lx("Commit link and repository do not match.","提交链接与所填仓库不一致，请核对。"),'sha');
  const sha = (match?.[2] || text).toLowerCase();
  requireValue(/^[a-f\d]{40}$/.test(sha) && !/^0+$/.test(sha), shaHint(),'sha');
  return sha;
}

function validatePath(path) {
  requireValue(path.trim() && path.length<=1024 && !control.test(path) && !/^[a-z]:|\\/i.test(path)
    && !path.split('/').some(part => ['', '.', '..'].includes(part)),
    lx("Use a relative path such as src/sample.txt. Avoid drive letters, empty parts, .. and control characters. Maximum 1,024 characters.","请填写仓库内的相对路径，例如 src/目录/文件名。不要带盘符、空目录、.. 或控制字符。最长 1024 字符。"),'path');
  return path;
}

function range(first, last, total) {
  if (!first && !last) return {start:null,end:null};
  const read = (value,field) => {
    requireValue(/^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)), lx("Start at line 1 or higher. Leave the end blank for one line.","行号应是从 1 开始的整数，单行只填起始行。"),field);
    requireValue(total == null || Number(value)<=total, lx("Outside the file. Check the line count.","行号超出本地文件范围，请按实际行数填写。"),field);
    return Number(value);
  };
  const start = read(first,'start');
  const end = last ? read(last,'end') : start;
  requireValue(end>=start,lx("The last line must follow or equal the first.","结束行不能小于起始行，请交换两个行号。"),'end');
  return {start,end};
}

export function manual({repo,sha,path,start,end,plain=false},total) {
  repo = repository(repo.trim() || inferRepo(sha));
  sha = commit(sha,repo);
  path = validatePath(path.replaceAll('\\','/'));
  const lines = range(start.trim(),end.trim(),total);
  return {repo,sha,path,...lines,plain:plain || Boolean(lines.start && /\.(md|mdx|markdown|mdown|mkd)$/i.test(path))};
}

// Match the raw URL first. URL() would silently resolve '..' and backslashes.
export function parseLink(raw) {
  const text = raw.trim();
  const parts = /^https:\/\/github\.com\/([^/?#]+\/[^/?#]+)\/blob\/([^/?#]+)\/([^?#]+)(\?[^#]*)?(#.*)?$/i.exec(text);
  requireValue(parts && text.split('/')[5]==='blob' && !control.test(text) && text.length<16000,
    lx("Paste an https://github.com/ file link containing /blob/. Open the file first.","请粘贴以 https://github.com/ 开头、包含 /blob/ 的文件链接。请勿粘贴 PR 或目录地址。"),'url');
  const [,repo,sha,pathname,query,anchor] = parts;
  requireValue(sha.trim()===sha,shaHint(),'url');
  requireValue(!query || query==='?plain=1',lx("Only ?plain=1 is supported. Copy the permalink again.","只支持 ?plain=1 参数。请从文件页重新复制固定链接。"),'url');
  let path;
  try {
    path=pathname.split('/').map(segment=>{
      const decoded = decodeURIComponent(segment);
      if (/[/\\]/.test(decoded)) throw new Error();
      return decoded;
    }).join('/');
  } catch {
    throw Object.assign(new Error(lx("Invalid path encoding. Copy the address again. Use %25 for a literal percent sign.","路径编码有误。请重新复制原始链接，文件名中的 % 应写成 %25。")),{field:'url'});
  }
  const lines = anchor && /^#L(\d+)(?:-L(\d+))?$/.exec(anchor);
  requireValue(!anchor || lines,lx("Use a range such as #L8 or #L8-L12.","行号格式应为 #L8 或 #L8-L12。"),'url');
  requireValue(repository(repo)===repo && !sha.includes(':'),lx("Check the repository and commit ID.","请检查仓库名称和提交号。"),'url');
  return manual({repo,sha,path,start:lines?.[1]||'',end:lines?.[2]||'',plain:Boolean(query)});
}

function encoded(segment) {
  return encodeURIComponent(segment).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
}
export function link({repo,sha,path,start,end,plain}) {
  const hash = start ? '#L'+start+(end!==start ? '-L'+end : '') : '';
  return 'https://github.com/'+repo+'/blob/'+sha+'/'+path.split('/').map(encoded).join('/')+(plain?'?plain=1':'')+hash;
}
export function lineLabel({start,end}) {
  return start ? lx("Line ","第 ")+start+(start!==end?'–'+end:'')+lx(" lines"," 行") : lx("Whole file","整个文件");
}

export function readLines(bytes, encoding='auto') {
  requireValue(bytes.length>0 && bytes.length<=FILE_LIMIT,lx("Choose a nonempty text file up to 2 MiB.","请选择非空文本文件，大小不超过 2 MiB。"));
  if (encoding==='auto') {
    if (bytes[0]===255 && bytes[1]===254) encoding='utf-16le';
    else if (bytes[0]===254 && bytes[1]===255) encoding='utf-16be';
    else encoding='utf-8';
  }
  let value;
  try {
    value=new TextDecoder(encoding,{fatal:true}).decode(bytes);
  } catch {
    throw new Error(lx("Unable to decode this text. Try GB18030 or save a UTF-8 copy.","无法按当前编码读取。请切换到 GB18030 或将文件另存为 UTF-8。"));
  }
  requireValue(value && !/[\x00-\x08\x0e-\x1f]/.test(value),lx("Choose a nonempty file containing text only.","文件为空或包含二进制数据，请换用文本文件。"));
  const lines=value.split(/\r\n?|\n/,20002);
  if (lines.at(-1)==='') lines.pop();
  requireValue(lines.length<=20000,lx("Over 20,000 lines. Enter line numbers or paste a permalink.","文件超过 20,000 行，请直接填写行号或粘贴固定链接。"));
  return lines;
}

export function prepare(item) {
  requireValue(item && ['repo','sha','path','reason','suggestion'].every(key=>typeof item[key]==='string') &&
    typeof item.plain==='boolean' && ((item.start===null && item.end===null) ||
    (Number.isSafeInteger(item.start) && Number.isSafeInteger(item.end))), lx("Missing or invalid draft fields.","条目字段缺失或类型错误。"));
  const target = manual({...item,start:String(item.start??''),end:String(item.end??'')});
  requireValue(item.repo===target.repo && item.sha===target.sha && item.path===target.path,lx("Invalid repository, commit or path in the draft.","条目的仓库、提交号或路径格式有误。"));
  function clean(value,field) {
    const result = value.replace(/\r\n?/g,'\n').trim();
    requireValue(result.length<=2000 && !control.test(result.replace(/[\t\n]/g,'')),
      lx("Limit each field to 2,000 characters. Remove control characters.","每栏最多 2,000 字符，请移除特殊控制字符。"),field);
    return result;
  }
  const reason=clean(item.reason,'reason');
  requireValue(reason,lx("Explain what needs attention.","写下漏改原因，让对方知道需要检查什么。"),'reason');
  return {...target,reason,suggestion:clean(item.suggestion,'suggestion')};
}

function checked(items) {
  requireValue(Array.isArray(items) && items.length>0 && items.length<=MAX_ITEMS,lx("A draft requires 1 to 60 notes.","每份草稿需有 1 至 60 处批注。"));
  return items.map(prepare);
}
export function serialize(items) {
  return JSON.stringify({format:'LXLineMemo', version:1, items:checked(items)},null,2);
}
export function deserialize(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error(lx("Invalid JSON. Select a file from Save draft.","无法读取 JSON，请选择用“保存草稿”下载的文件。")); }
  requireValue(['ReviewNote','XytlxLineMemo','LXLineMemo'].includes(data?.format) && data.version===1,lx("Select a version 1 JSON draft saved by LXLineMemo.","请使用 LXLineMemo 保存的第 1 版 JSON 草稿。"));
  return checked(data.items);
}

function literal(text) {
  return text.replace(/[\\\x21-\x2a\-\[\]<>@_~\x60{}|]/g,'\\$&')
    .split('\n').map(s=>s.trim()||'&#160;').join('  \n  ');
}
export function markdown(items) {
  const lines=checked(items).map(item=>{
    const label = item.repo+' · '+item.path;
    const fence = String.fromCharCode(96).repeat(1+Math.max(0,...(label.match(/\x60+/g)||[]).map(x=>x.length)));
    const pad = label.endsWith(String.fromCharCode(96))?' ':'';
    const title = fence+pad+label+pad+fence+' · '+lineLabel(item);
    const parts = ['- [ ] ['+title+']('+link(item)+')',lx("**Issue** ","**原因** ")+literal(item.reason)];
    if(item.suggestion) parts.push(lx("**Suggestion** ","**建议** ")+literal(item.suggestion));
    return parts.join('  \n  ');
  });
  return lx("### Suggested follow-up changes\n\n","### 建议补充的修改\n\n")+lines.join('\n\n');
}
