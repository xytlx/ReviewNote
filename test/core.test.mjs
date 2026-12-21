import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/core.mjs';

const sha = 'b212af08a6cffbb434f3c8a2795a579e092792fd';
const repo = 'github/codeql';
const base = 'https://github.com/github/codeql/blob/' + sha + '/';
const single = {repo, sha, path:'README.md', start:14, end:14, plain:true};
const note = {...single, reason:'旧参数仍在使用', suggestion:'更新示例'};

function check(name, methods, run) {
  test(name, () => {
    for (const key of methods.split(' ')) assert.equal(typeof api[key], 'function', key);
    run();
  });
}

check('GitHub Docs 的 CodeQL 固定链接能还原仓库、文件和整文件范围','parseLink link',()=>{
  const item = api.parseLink(' '+base+'README.md ');
  assert.deepEqual(item,{repo,sha,path:'README.md',start:null,end:null,plain:false});
  assert.equal(api.link(item),base+'README.md');
});
check('Markdown 源文件行号保留 plain=1，单行只生成一次锚点','parseLink link',()=>{
  assert.deepEqual(api.parseLink(base+'README.md?plain=1#L14'),single);
  assert.equal(api.link(api.parseLink(base+'README.md#L14-L14')),base+'README.md?plain=1#L14');
});
check('多行、空格、中文、百分号、加号、括号和井号只编解码一次','parseLink link',()=>{
  const url=base+'%E6%96%87%20%E6%A1%A3/a%2520%2B%23%28x%29.ts#L2-L10';
  const item = api.parseLink(base+'文 档/a%2520+%23(x).ts#L2-L10');
  assert.deepEqual(item,{repo,sha,path:'文 档/a%20+#(x).ts',start:2,end:10,plain:false});
  assert.equal(api.link(item),url);
  assert.deepEqual(api.parseLink(url),item);
});
check('不把分支、标签、短哈希和全零值视为固定链接','parseLink',()=>{
  for(const ref of ['main','feature/x','v3.0','deadbee','0'.repeat(40),'a'.repeat(41)]){
    assert.throws(()=>api.parseLink(base.replace(sha,ref)+'x.txt'), /40.*Y/);
  }
});
check('拒绝伪造域名、鉴权参数、非文件链接、非规范路径和编码','parseLink',()=>{
  for(const url of [base.replace('https','http'),base.replace('.com','.com.bad'),base.replace('github.com','u@github.com'),
    base.replace('blob','tree'),base.replace('github.com','github.com:443'),base.replace('codeql','..'),
    ...['','/a','a//b','a/b/','a/../b','%2E./abc','a%2fb','a%5Cb','x\\y','%00a','a%09','x%E2%80%AE','%FF','a%','x?token=123','x?plain=0'].map(p=>base+p)]){
    assert.throws(()=>api.parseLink(url),Error,url);
  }
});
check('拒绝含糊、倒序、非正整数或溢出行号','parseLink',()=>{
  for(const anchor of ['#','#L0','#L5-L3','#L3-7','#L03','#L1.5','#L-2','#L1C1','#L1-L999999999999999999999','#L1#L2']){
    assert.throws(()=>api.parseLink(base+'x'+anchor), /行/);
  }
});
check('提交号内的空白和伪造的路由不能被静默修正','parseLink',()=>{
  for(const url of [base.replace(sha,' '+sha)+'a',base.replace(sha,sha+' ')+'b',base.replace('/blob/','/BLOB/')+'c']){
    assert.throws(()=>api.parseLink(url));
  }
});
check('只粘贴提交页地址也能推导仓库，已填仓库时必须核对','manual',()=>{
  const target=api.manual({repo:'',sha:'https://github.com/github/codeql/commit/'+sha,path:'a',start:'',end:''});
  assert.equal(target.repo,repo);
  assert.equal(target.sha,sha);
});
check('仓库主页和提交页可粘贴，手填路径按原文处理，兼容相对 Windows 路径','manual link',()=>{
  const target=api.manual({repo:'https://github.com/github/codeql.git/',sha:'https://github.com/Github/codeql/commit/'+sha.toUpperCase(),path:'指南\\ a%.md',start:'14',end:''});
  assert.deepEqual(target,{...single,path:'指南/ a%.md'});
  assert.equal(api.link(target),base+'%E6%8C%87%E5%8D%97/%20a%25.md?plain=1#L14');
  assert.equal(api.manual({repo,sha,path:'a.txt',start:'',end:''}).start,null);
});
check('手填模式拒绝不匹配的提交仓库、绝对路径、危险路径、错误行号和超出本地文件的选区','manual',()=>{
  for(const patch of [{repo:'a/b/c'},{repo:'https://other.test/a/b'},{sha:'https://github.com/x/y/commit/'+sha},{sha:'main'},
    {path:'../x'},{path:'./a'},{path:'C:\\xxx'},{path:'C:/abc'},{path:'/home/a'},{path:'x//y'},{path:'z\u0000'},
    {start:'0'},{start:'1e2'},{start:'',end:'2'},{end:'3'},{end:'9'}]){
    assert.throws(()=>api.manual({repo,sha,path:'a',start:'4',end:'7',...patch},8));
  }
});
check('本地解码处理 BOM、CRLF、尾行、空白行与显式 GB18030','readLines',()=>{
  assert.deepEqual(api.readLines(new TextEncoder().encode('\uFEFFa\r\n\r\nb\n')),['a','','b']);
  assert.deepEqual(api.readLines(Uint8Array.of(255,254,65,0,10,0,66,0)),['A','B']);
  assert.deepEqual(api.readLines(Uint8Array.of(254,255,0,65)),['A']);
  assert.deepEqual(api.readLines(Uint8Array.of(0xd6,0xd0),'gb18030'),['中']);
  assert.deepEqual(api.readLines(new TextEncoder().encode('a\rb\r')),['a','b']);
});
check('拦截二进制、空文件、非法 UTF-8、过长文件','readLines',()=>{
  for(const bytes of [Uint8Array.of(1,0,2),Uint8Array.of(0xff),new Uint8Array(),
    new Uint8Array(2100000),new TextEncoder().encode('a\n'.repeat(20001))]){
    assert.throws(()=>api.readLines(bytes));
  }
});
check('多处批注汇成一条可勾选的 Markdown，顺序和文本换行明确','markdown',()=>{
  const result = api.markdown([note,{...note,path:'a b.ts',plain:false,start:1,end:4,reason:'甲\n乙',suggestion:''}]);
  assert.equal(result,[
    '### 建议补充的修改','',
    '- [ ] [~github/codeql · README.md~ · 第 14 行]('+base+'README.md?plain=1#L14)  ',
    '  **原因** 旧参数仍在使用  ','  **建议** 更新示例','',
    '- [ ] [~github/codeql · a b.ts~ · 第 1–4 行]('+base+'a%20b.ts#L1-L4)  ',
    '  **原因** 甲  ','  乙'
  ].join('\n').replaceAll('~',String.fromCharCode(96)));
});
check('文件名含反引号时不能跳出链接，批注中的图片、提及和标签保持普通文本','markdown',()=>{
  const result=api.markdown([{...note,path:'x'+String.fromCharCode(96)+'](x)',reason:'![a](x) <b> @user #12'}]);
  assert.ok(result.includes(String.fromCharCode(96).repeat(2)));
  assert.ok(result.includes('x%60%5D%28x%29'));
  assert.ok(result.includes('\\!\\[a\\]\\(x\\) \\<b\\> \\@user \\#12'));
});
check('保存只保留批注字段，可导回同一顺序与内容，不含临时源文件','serialize deserialize',()=>{
  const draft=api.serialize([{...note,source:'do-not-save'}, {...note,reason:'二'}]);
  assert.ok(!draft.includes('do-not-save'));
  assert.deepEqual(api.deserialize(draft),[note,{...note,reason:'二'}]);
});
check('错误 JSON、未知版本、缺字段、无效行号与无效链接整批拒绝','deserialize serialize',()=>{
  const data=JSON.parse(api.serialize([note]));
  for(const bad of ['x','{}','null','[]',JSON.stringify({...data,version:999}),JSON.stringify({...data,items:[]}),
    ...[{repo:'bad'},{sha:'dev'},{path:'../a'},{path:'x\\y'},{path:'\ud800'},{plain:'false'},{reason:' '},{reason:'过'.repeat(2001)},
      {suggestion:[]},{start:null},{end:0},{start:1.5},{end:'14'}].map(p=>JSON.stringify({...data,items:[note,{...note,...p}]}))]){
    assert.throws(()=>api.deserialize(bad));
  }
});
