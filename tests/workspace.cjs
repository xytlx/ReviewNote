// Standalone desktop regression. Playwright and the browser are test tools only.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const name = 'LXLineMemo';
const pageFile = path.resolve(process.argv[2] || path.join(__dirname,'..',name+'.html'));
const captureDir = process.argv[4];
async function check(channel) {
 const b = await chromium.launch({channel,headless:true});
 try {
  const ctx = await b.newContext({locale:'zh-CN',offline:true,viewport:{width:1440,height:900},colorScheme:'light',reducedMotion:'reduce',acceptDownloads:true});
  const p = await ctx.newPage(), failures = [];
  p.setDefaultTimeout(7500);
  p.on('pageerror',e=>failures.push(e.message));
  p.on('request',r=>{if(/^https?:/i.test(r.url())) failures.push('External request')});
  const click = selector=>p.locator(selector).first().click();
  const text = selector=>p.locator(selector).first().innerText();
  const current = ()=>p.locator('html').getAttribute('lang');
  const capture = async key=>{
   await p.evaluate(()=>document.fonts.ready);
   await p.waitForTimeout(200);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Desktop page overflow');
   if(captureDir) {
    fs.mkdirSync(captureDir,{recursive:true});
    await p.screenshot({path:path.join(captureDir,name+'-'+key+'.png')});
   }
  };
  const locale = async id=>{
   await p.locator('#'+id).press('Enter');
   await p.waitForFunction(x=>document.documentElement.lang === x,id==='en'?'en':'zh-CN');
   assert.equal(await p.locator('#'+id).getAttribute('aria-pressed'),'true');
  };
  await p.goto(pathToFileURL(pageFile).href);
  assert.equal(await current(),'en','Use English on the first visit regardless of the system locale');
  assert((await p.title()).includes(name));
  await p.waitForTimeout(320);
  await capture('en');
await click('#demo');
  assert.equal(await text('#count'),'2');
  await click('#list button[aria-label="Edit"]');
  await p.fill('#reason','Check the quick start after the docs move.');
  await p.waitForSelector('#notice',{state:'hidden'});
  await capture('action');
  await click('#add');
  const wait=p.waitForEvent('download');
  await click('#save');
  const data=JSON.parse(fs.readFileSync(await (await wait).path(),'utf8'));
  assert.equal(data.items.length,2);
  assert.equal(data.format,'LXLineMemo');
  data.format='ReviewNote';
  await p.setInputFiles('#importFile',{name:'saved.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await click('#okConfirm');
  await locale('zh');
  assert.match(await text('#list'),/Check the quick start/);
  await click('#demo');
  await click('#okConfirm');
  await click('#manualMode');
  await p.fill('#repo','example-workspace/review-guide');
  await p.fill('#sha','0123456789abcdef0123456789abcdef01234567');
  await p.setInputFiles('#source',{name:'notes.md',mimeType:'text/plain',buffer:Buffer.from('发布前核对\n更新示例链接\n核对快速上手步骤\n检查文档路径\n提交审阅草稿')});
  await click('#code [data-line="2"]');
  await click('#code [data-line="3"]');
  await p.fill('#reason','清单中的链接仍指向旧版本。');
  await p.evaluate(()=>window.scrollTo(0,0));
  await p.waitForSelector('#notice',{state:'hidden'});
  await capture('zh');
  assert.equal(await p.inputValue('#end'),'3');
  assert.equal(await current(),'zh-CN');
  await p.reload();
  assert.equal(await current(),'zh-CN','Remember the language');
  await locale('en');
  await p.reload();
  assert.equal(await current(),'en','Remember English when selected again');
  for(const [w,h] of [[1280,720],[1024,720],[760,500]]) {
   await p.setViewportSize({width:w,height:h});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Desktop window overflow at '+w);
  }
  await ctx.close();
  const blocked=await b.newContext({offline:true,locale:'zh-CN'});
  const fresh=await blocked.newPage();
  fresh.on('pageerror',e=>failures.push(e.message));
  await fresh.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Disabled','SecurityError')}}));
  await fresh.goto(pathToFileURL(pageFile).href);
  assert.equal(await fresh.locator('html').getAttribute('lang'),'en');
  await fresh.locator('#zh').click({timeout:5000});
  assert.equal(await fresh.locator('html').getAttribute('lang'),'zh-CN');
  await blocked.close();
  assert.deepEqual(failures,[]);
  console.log('PASS',name,channel,b.version(),'offline desktop workflow, language retention, storage unavailable');
 } finally {await b.close()}
}
(async()=>{for (const c of process.argv[3]?[process.argv[3]]:['msedge','chrome'])await check(c)})().catch(e=>{console.error(e);process.exitCode=1});
