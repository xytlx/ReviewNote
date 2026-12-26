// Runs as an inline module after core.mjs in the portable HTML.
const $ = id=>document.getElementById(id);
const value = id=>$(id).value;
const set = (id,text)=>{ $(id).textContent=text; };
const show = (id,on)=>{ $(id).hidden=!on; };
const node = (tag,text,cls)=>{
  const element=document.createElement(tag);
  if(text!=null) element.textContent=text;
  if(cls) element.className=cls;
  return element;
};
function icon(name) {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','icon');
  svg.setAttribute('aria-hidden','true');
  const use=document.createElementNS(ns,'use');
  use.setAttribute('href','#i-'+name);
  svg.append(use);
  return svg;
}
document.querySelectorAll('[data-icon]').forEach(el=>el.prepend(icon(el.dataset.icon)));
function pressed(a,b,first){
  $(a).setAttribute('aria-pressed',String(first));
  $(b).setAttribute('aria-pressed',String(!first));
}
let noticeTimer;
function notify(message,bad=false) {
  clearTimeout(noticeTimer);
  set('notice',message);
  $('notice').classList.toggle('bad',bad);
  show('notice',true);
  noticeTimer=setTimeout(()=>show('notice',false),bad?6000:3100);
}
function report(id,message=''){
  set(id,message);
  show(id,Boolean(message));
}
function confirmAction(title,detail,action,done){
  set('confirmTitle',title); set('confirmText',detail); set('okConfirm',action);
  $('okConfirm').onclick=()=>{ $('confirm').close(); done(); };
  $('confirm').showModal();
}
$('cancelConfirm').onclick=()=>$('confirm').close();
$('help').onclick=$('how').onclick=()=>$('guide').showModal();
document.querySelectorAll('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());

let items=[],deleted=[],editing=null,demo=false,dirty=false;
let manualMode=false,rawMode=false,submitted=false,plain=false;
let currentFile=null,lines=null,fileProblem='',page=0,anchor=null;
let reusedLocation=null;
const pageSize=200;
const fields=['url','repo','sha','path','start','end','reason','suggestion'];

function mode(isManual) {
  manualMode=isManual;
  pressed('urlMode','manualMode',!isManual);
  show('manualFields',isManual);
  show('urlFields',!isManual);
}
function target(){
  if(!manualMode) return parseLink(value('url'));
  if(currentFile && !lines) throw Object.assign(new Error(fileProblem||lx("Still reading your file. Please wait.","文件还在读取，请稍候。")),{field:'pick'});
  return manual({repo:value('repo'),sha:value('sha'),path:value('path'),
    start:value('start'),end:value('end'),plain},lines?.length);
}
function switchMode(next){
  if(next===manualMode) return;
  let previous;
  try {previous=target();} catch { /* Preserve incomplete input in its own tab. */ }
  if(previous && next) {
    // Keep a loaded local source only if the link still names the same file and revision.
    if(currentFile){
      try{
        const local=manual({repo:value('repo'),sha:value('sha'),path:value('path'),start:'',end:''});
        if(['repo','sha','path'].some(key=>local[key]!==previous[key])) detachFile();
      }catch{detachFile();}
    }
    for(const key of ['repo','sha','path','start','end']) $(key).value=previous[key]??'';
    plain=previous.plain;
    anchor=null;
    markLines();
  } else if(previous && !next) {
    $('url').value=link(previous);
  }
  mode(next);
  submitted=false;
  update();
}
$('manualMode').onclick=()=>switchMode(true);
$('urlMode').onclick=()=>switchMode(false);
function view(isRaw) {
  rawMode=isRaw;
  pressed('previewMode','rawMode',!isRaw);
  update();
}
$('previewMode').onclick=()=>view(false);
$('rawMode').onclick=()=>view(true);

function markLines(){
  const first=Number(value('start')),last=Number(value('end'))||first;
  for(const row of $('code').children){
    const n=Number(row.dataset.line);
    row.setAttribute('aria-pressed',String(first>0 && n>=first && n<=last));
  }
  const valid=first>0 && Number.isSafeInteger(first) && Number.isSafeInteger(last) && last>=first;
  set('selection',valid ? lx("Selected ","已选 ")+lineLabel({start:first,end:last})+lx(". Total of ","，共 ")+(last-first+1)+lx(" lines."," 行。") : lx("Leave both blank for a link to the whole file.","行号都留空时，将指向整个文件。"));
}
function clearLines() {
  anchor=null;
  $('start').value=$('end').value='';
  markLines();
}
function renderFile(){
  $('code').replaceChildren();
  show('viewer',Boolean(lines));
  show('fileBar',Boolean(currentFile));
  set('fileName',currentFile?currentFile.name+(lines?' · '+lines.length+lx(" lines"," 行"):''):'');
  report('fileError',fileProblem);
  if(!lines) return;
  const fragment=document.createDocumentFragment();
  const from=page*pageSize;
  for(let i=from;i<Math.min(from+pageSize,lines.length);i++){
    const row=node('button');
    row.dataset.line=i+1;
    row.tabIndex=i===from?0:-1;
    row.append(node('span',i+1),document.createTextNode(lines[i]));
    row.setAttribute('aria-label',lx("Line ","第 ")+(i+1)+lx(" · "," 行 ")+lines[i].slice(0,160));
    fragment.append(row);
  }
  $('code').append(fragment);
  $('code').scrollTop=0;
  $('code').scrollLeft=0;
  show('pages',lines.length>pageSize);
  set('pageNum',(page+1)+' / '+Math.ceil(lines.length/pageSize));
  $('previousPage').disabled=page===0;
  $('nextPage').disabled=from+pageSize>=lines.length;
  markLines();
}
$('code').onfocusin=event=>{
  const row=event.target.closest('button');
  if(row){
    const prev=$('code').querySelector('button[tabindex="0"]');
    if(prev) prev.tabIndex=-1;
    row.tabIndex=0;
  }
};
$('code').onkeydown=event=>{
  const row=event.target.closest('button');
  if(!row) return;
  const dest={ArrowUp:row.previousElementSibling,ArrowDown:row.nextElementSibling,
    Home:$('code').firstElementChild,End:$('code').lastElementChild};
  if(Object.hasOwn(dest,event.key)){
    event.preventDefault();
    dest[event.key]?.focus();
  }
};
$('code').onclick=event=>{
  const row=event.target.closest('button');
  if(!row) return;
  const n=Number(row.dataset.line);
  const prior=event.shiftKey?Number(value('start'))||anchor:anchor;
  if(prior){
    $('start').value=Math.min(n,prior);
    $('end').value=Math.max(n,prior);
    anchor=null;
  }else{
    $('start').value=n;
    $('end').value='';
    anchor=n;
  }
  markLines();
  update();
};
$('clearRange').onclick=()=>{clearLines();update();};
$('previousPage').onclick=()=>{page--;renderFile();};
$('nextPage').onclick=()=>{page++;renderFile();};
function detachFile(){
  currentFile=null;lines=null;fileProblem='';page=0;anchor=null;
  $('source').value='';
  renderFile();
}
$('removeFile').onclick=()=>{detachFile();update();};
async function loadFile(file,replaceName) {
  reusedLocation=null;
  const encoding=value('encoding');
  const oldName=currentFile?.name;
  currentFile=file;
  fileProblem='';lines=null;page=0;
  clearLines();
  if(replaceName) {
    const oldPath=value('path').replaceAll('\\','/');
    if(!oldPath || oldPath===oldName || oldPath.split('/').at(-1)!==file.name) $('path').value=file.name;
    plain=false;
  }
  renderFile();
  update();
  try {
    if(file.size>FILE_LIMIT) throw new Error(lx("File exceeds 2 MiB. Remove it to enter line numbers manually.","文件超过 2 MiB。可移除文件后直接填写行号。"));
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(currentFile!==file || value('encoding')!==encoding) return;
    lines=readLines(bytes,encoding);
  }catch(e){
    if(currentFile!==file || value('encoding')!==encoding) return;
    fileProblem=e instanceof DOMException?lx("Could not read the file. Select it again.","文件无法读取，请重新选择。"):e.message;
  }
  renderFile();
  update();
}
$('pick').onclick=()=>$('source').click();
$('source').onchange=()=>{
  const file=$('source').files[0];
  if(file) loadFile(file,true);
  $('source').value='';
};
$('encoding').onchange=()=>{if(currentFile) loadFile(currentFile,false);};

function resetEditor(keepLocal=false){
  editing=null;
  submitted=false;
  $('reason').value=$('suggestion').value=$('url').value='';
  clearLines();
  // Retain location for another range, without treating this as unfinished work.
  reusedLocation=keepLocal?editorSnapshot():null;
  if(!keepLocal){
    detachFile();
    $('repo').value=$('sha').value=$('path').value='';
    $('encoding').value='auto';
    plain=false;
  }
  set('editorTitle',lx("Add a note","新增批注"));
  $('reset').replaceChildren(icon('undo'),lx("Reset","重置"));
  $('add').replaceChildren(icon('plus'),lx("Add to draft","加入草稿"));
}
function edit(item){
  const begin=()=>{
    resetEditor();
    editing=item;
    mode(false);
    $('url').value=link(item);
    $('reason').value=item.reason;
    $('suggestion').value=item.suggestion;
    set('editorTitle',lx("Edit note ","编辑第 ")+(items.indexOf(item)+1)+lx(""," 处"));
    $('reset').replaceChildren(icon('close'),lx("Cancel edit","取消编辑"));
    $('add').replaceChildren(icon('save'),lx("Save changes","保存修改"));
    update();
    $('reason').focus({preventScroll:true});
    $('editorTitle').scrollIntoView({block:'center'});
  };
  if(hasInput() && editorSnapshot()!==reusedLocation) confirmAction(lx("Edit this note instead?","改为编辑这条批注？"),lx("Current input and selection will be replaced. Added notes stay in the draft.","当前输入和选行将被替换，已加入的批注会保留。"),lx("Continue","继续编辑"),begin);
  else begin();
}
function editorSnapshot(){
  return JSON.stringify(fields.map(value));
}
function hasInput(){
  return fields.some(key=>value(key)!=='') || Boolean(currentFile);
}
$('reset').onclick=()=>{
  const clear=()=>{resetEditor();update();};
  if(editing){mode(false);clear();}
  else if(hasInput()) confirmAction(lx("Clear your input?","清空正在填写的内容？"),lx("This clears the editor and selected lines. Added notes stay in the draft.","将清空输入和选行，已加入的批注不受影响。"),lx("Clear input","清空输入"),clear);
  else clear();
};
function commitNote(){
  submitted=true;
  const candidate=update();
  if(!candidate){
    const bad=document.querySelector('#editor [aria-invalid=true]');
    bad?.focus();
    if(bad) bad.scrollIntoView({block:'center'});
    return;
  }
  const wasEditing=Boolean(editing);
  if(wasEditing) items[items.indexOf(editing)]=candidate;
  else items.push(candidate);
  dirty=true;
  resetEditor(manualMode&&!wasEditing);
  view(false);
  if(!wasEditing) $('list').scrollTop=$('list').scrollHeight;
  notify((wasEditing?lx("Changes saved","修改已应用"):lx("Added to draft","已加入草稿"))+lx(". Total of ","，共 ")+items.length+lx("."," 处。"));
  if(matchMedia('(max-width:950px)').matches) $('draftTitle').scrollIntoView({block:'center'});
}
$('add').onclick=commitNote;
function move(item,offset){
  const pos=items.indexOf(item);
  items.splice(pos,1);
  items.splice(pos+offset,0,item);
  dirty=true;update();
  const row=$('list').children[pos+offset];
  row?.querySelector(lx("button[aria-label=\"Edit\"]","button[aria-label=\"编辑\"]"))?.focus();
  notify(lx("Moved to position ","已移至第 ")+(pos+offset+1)+lx("."," 处。"));
}
function remove(item){
  const pos=items.indexOf(item);
  deleted.push({item,pos});
  if(deleted.length>MAX_ITEMS) deleted.shift();
  items.splice(pos,1);
  dirty=true;update();
  $('undo').focus({preventScroll:true});
  notify(lx("One note deleted. Choose Undo deletion to restore it.","已删除 1 处，可在草稿上方撤销。"));
}
$('undo').onclick=()=>{
  const last=deleted.pop();
  items.splice(last.pos,0,last.item);dirty=true;update();
  notify(lx("Note restored.","已恢复批注。"));
};
function actionButton(text,symbol,callback,disabled=false,compact=false){
  const btn=node('button');
  btn.append(icon(symbol));
  if(!compact) btn.append(text);
  btn.title=text;
  btn.setAttribute('aria-label',text);
  btn.onclick=callback;
  btn.disabled=disabled;
  return btn;
}
function article(item,index,live){
  const card=node('article',null,live?'live':'');
  const top=node('div',null,'itemTop');
  top.append(node('span',index+1,'badge'),node('strong',item.path),node('span',lineLabel(item),'sub'));
  const meta=node('div',item.repo+'  ·  '+item.sha.slice(0,10),'meta');
  meta.title=link(item);
  card.append(top,meta);
  for(const [title,body] of [[lx("Issue","原因"),item.reason],[lx("Suggestion","建议"),item.suggestion]]) {
    if(!body) continue;
    const p=node('p');
    p.append(node('b',title),document.createTextNode(body));
    card.append(p);
  }
  if(!live){
    const locked=Boolean(editing);
    const ops=node('div',null,'ops');
    const del=actionButton(lx("Delete","删除"),'delete',()=>remove(item),locked);
    del.className='remove';
    ops.append(
      actionButton(lx("Move up","上移"),'up',()=>move(item,-1),locked||index===0,true),
      actionButton(lx("Move down","下移"),'down',()=>move(item,1),locked||index===items.length-1,true),
      actionButton(lx("Edit","编辑"),'edit',()=>edit(item),locked),del);
    card.append(ops);
  } else card.append(node('p',editing?lx("Proposed edit","修改预览"):lx("Pending","待加入"),'sub'));
  return card;
}

function preview(candidate){
  const staged=items.slice();
  if(candidate) {
    if(editing) staged[items.indexOf(editing)]=candidate;
    else staged.push(candidate);
  }
  const pending=Boolean(editing||value('reason').trim()||value('suggestion').trim());
  const locked=!items.length||pending;
  for(const id of ['copy','export','save']) $(id).disabled=locked;
  show('empty',!staged.length);
  show('raw',rawMode && staged.length);
  show('list',!rawMode && staged.length);
  set('count',items.length);
  show('history',deleted.length);
  set('deleted',lx("Recoverable notes · ","可恢复 ")+deleted.length+lx(""," 处"));
  $('undo').disabled=Boolean(editing)||items.length>=MAX_ITEMS;
  show('pending',pending);
  set('pending',candidate?(editing?lx("Save your changes or cancel editing before exporting.","正在预览修改，请先保存修改或取消编辑。"):lx("Choose Add to draft before exporting this note.","正在预览新批注，请先点“加入草稿”。")):
    lx("Finish this note or clear the editor before exporting.","当前输入尚未加入。请补全批注或清除输入后再导出。"));
  $('raw').value=rawMode && staged.length?markdown(staged):'';
  if(rawMode) $('list').replaceChildren();
  else {
    const bottom=$('list').scrollHeight-$('list').scrollTop-$('list').clientHeight<18;
    $('list').replaceChildren(...staged.map((item,i)=>article(item,i,item===candidate)));
    if(candidate&&!editing&&bottom) $('list').scrollTop=$('list').scrollHeight;
  }
}
function update(){
  for(const field of [...fields,'pick']) $(field).removeAttribute('aria-invalid');
  for(const id of ['linkError','manualError','noteError']) report(id);
  show('resolved',false);
  show('linkTip',true);
  set('length',value('reason').length+' / 2000');
  let location,candidate;
  try{
    location=target();
    if(!manualMode){
      show('resolved',true);
      show('linkTip',false);
      set('resolved',location.repo+' · '+lineLabel(location)+'\n'+location.path+lx("\nCommit ","\n提交 ")+location.sha+lx(" (format checked only)","（仅核对格式）"));
    }
  }catch(e){
    if(submitted || (!manualMode && value('url').trim())) {
      report(manualMode?'manualError':'linkError',e.message);
      $(manualMode?e.field||'path':'url').setAttribute('aria-invalid','true');
    }
  }
  if(location && (submitted || value('reason').trim())){
    try{
      if(!editing && items.length>=MAX_ITEMS) throw new Error(lx("Limit of 60 notes. Save and start a new draft.","已达到 60 处，请先保存，再新建另一份草稿。"));
      candidate=prepare({...location,reason:value('reason'),suggestion:value('suggestion')});
    }catch(e){
      report('noteError',e.message);
      $(e.field||'reason').setAttribute('aria-invalid','true');
    }
  }
  preview(candidate);
  return candidate;
}
for(const key of fields) $(key).oninput=()=>{
  if(key==='sha'&&!value('repo').trim()) $('repo').value=inferRepo(value('sha'));
  if(key==='start'||key==='end'){anchor=null;markLines();}
  if(key==='path') plain=false;
  update();
};

function replaceDraft(next,isDemo,question,success){
  const apply=()=>{
    items=next;
    deleted=[];demo=isDemo;dirty=false;
    resetEditor();
    mode(false);
    show('demoHint',demo);
    view(false);
    notify(success);
    if(next.length && matchMedia('(max-width:950px)').matches) $('draftTitle').scrollIntoView({block:'center'});
  };
  if(items.length||hasInput()||deleted.length) {
    confirmAction(question,lx("Replace ","当前 ")+items.length+lx(" notes, unfinished edits and undo history. Cancel to save the draft first."," 处批注、未加入的输入和撤销记录会被替换。若需保留，请取消并先保存草稿。"),lx("Replace draft","确认替换"),apply);
  }else apply();
}
$('new').onclick=()=>replaceDraft([],false,lx("Start a new draft?","新建空白草稿？"),lx("Blank draft created.","已新建空白草稿。"));
$('demo').onclick=()=>{
  const base='https://github.com/example-workspace/review-guide/blob/0123456789abcdef0123456789abcdef01234567/';
  replaceDraft([
    {...parseLink(base+'README.md?plain=1#L5-L8'),reason:lx("The quick start still points to the old docs site.","示例：学习文档已经迁移，这里的入门链接可能仍指向旧站。"),suggestion:lx("Update the link and check its destination.","同步更新链接，并确认新地址能打开。")},
    {...parseLink(base+'CONTRIBUTING.md?plain=1#L4'),reason:lx("The contribution guide links to the same page.","示例：贡献指南里也有同一份文档的入口。"),suggestion:lx("Check both references together.","请一并核对，避免两处说明不一致。")}
  ],true,lx("Load example draft?","载入示例草稿？"),lx("Two sample notes loaded. Try editing or reordering them.","已载入 2 处示例，可尝试编辑或调整顺序。"));
};
function download(name,text,type){
  const blob=new Blob([text],{type:type+';charset=utf-8'});
  const href=URL.createObjectURL(blob);
  const a=node('a');
  a.href=href;
  a.download=name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
  notify(lx("Download requested for ","已请求下载 ")+name+lx(". Check your downloads.","，请查看浏览器下载记录。"));
}
$('save').onclick=()=>{
  download('LXLineMemo.lxlinememo.json',serialize(items),'application/json');
  dirty=false;
};
$('export').onclick=()=>download('LXLineMemo.md',markdown(items),'text/markdown');
$('copyDialog').onclose=()=>{ $('copyText').value=''; };
$('copy').onclick=async()=>{
  const text=markdown(items);
  try{
    await navigator.clipboard.writeText(text);
    notify(lx("Markdown copied. Paste and preview it on GitHub.","已复制 Markdown，请在 GitHub 评论框粘贴并预览。"));
  }catch{
    $('copyText').value=text;
    $('copyDialog').showModal();
    $('copyText').focus();
    $('copyText').select();
  }
};
$('import').onclick=()=>$('importFile').click();
$('importFile').onchange=async()=>{
  const file=$('importFile').files[0];
  $('importFile').value='';
  if(!file) return;
  try{
    if(file.size>DRAFT_LIMIT) throw new Error(lx("File exceeds 4 MiB. Check that this is a draft.","文件超过 4 MiB，请检查是否为草稿。"));
    const data=deserialize(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
    replaceDraft(data,false,lx("Import ","导入 ")+data.length+lx(" notes?"," 处批注？"),lx("Imported ","已导入 ")+data.length+lx(" notes."," 处批注。"));
  }catch(e){
    const reason=e instanceof TypeError||e instanceof DOMException?lx("Select a UTF-8 draft file.","请检查是否为 UTF-8 草稿文件。"):e.message;
    notify(lx("Import failed. Draft unchanged. ","导入失败，原草稿未变。")+reason,true);
  }
};
window.addEventListener('beforeunload',event=>{
  if(dirty||editing||value('reason')||value('suggestion')){
    event.preventDefault();
    event.returnValue=true;
  }
});
lxInstall(()=>{
  $('notice').hidden=true;
  set('editorTitle',editing?lx('Edit note '+(items.indexOf(editing)+1),'编辑第 '+(items.indexOf(editing)+1)+' 处'):lx('Add a note','新增批注'));
  $('reset').replaceChildren(icon(editing?'close':'undo'),editing?lx('Cancel edit','取消编辑'):lx('Reset','重置'));
  $('add').replaceChildren(icon(editing?'save':'plus'),editing?lx('Save changes','保存修改'):lx('Add to draft','加入草稿'));
  const top=$('code').scrollTop;
  renderFile();
  $('code').scrollTop=top;
  markLines();
  update();
});
update();
