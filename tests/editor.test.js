import {after,before,test} from 'node:test';
import assert from 'node:assert/strict';
import {startBrowser,openPage} from '../scripts/lib/person.mjs';
import {file} from '../scripts/proof/tools.mjs';

let browser,p;
before(async()=>{
  browser=await startBrowser();
  p=await openPage(browser,{width:1280,height:800});
});
after(async()=>{
  await browser?.close();
  assert.deepEqual(p?.errors,[]);
  assert.deepEqual(p?.outside(),[]);
});
async function paste(data){
  await p.type('#paste-data',data);
  await p.click('#import-data');
}
const project=async()=>JSON.parse(await file(p,'save-project'));
test('one click switches ambiguous dots without changing the original',async()=>{
  const text='By;Antal\nAarhus;1.234\nOdense;2.345\nAalborg;987';
  await paste(text);
  assert.match(await p.text('#import-report'),/thousands/);
  assert.equal((await project()).table.rows[0][1],1234);
  await p.click('#import-report button');
  const saved=await project();
  assert.equal(saved.table.rows[0][1],1.234);
  assert.equal(saved.original,text);
  await p.choose('#kind','Bars');
  await p.choose('#numbers','1 234,5');
  assert.match(await file(p),/1,234/);
});
test('a map with no matches explains why it cannot be exported',async()=>{
  await paste('Name,Count\nLocal party,7\nGreen group,8');
  await p.choose('#kind','Map');
  const message=await p.text('#chart-options');
  assert.match(message,/0 matched/);
  assert.match(message,/Local party/);
  assert.match(message,/Green group/);
  assert.ok(await p.eval("['svg','png','pdf','html'].every(id=>document.getElementById(id).disabled) && document.querySelector('#embed').hidden"));
  await p.type('[data-cell="0:0"]','Denmark');
  assert.ok(await p.eval("!document.querySelector('#svg').disabled"));
});
test('reload restores work, redo replays undo, start again resets it',async()=>{
  await p.type('#chart-title','Keep the current project');
  await p.goto(await p.eval('location.href'));
  await p.waitFor("document.body.classList.contains('ready')");
  assert.equal(await p.value('#chart-title'),'Keep the current project');
  await p.type('#chart-title','A revision');
  await p.click('#undo');
  assert.equal(await p.value('#chart-title'),'Keep the current project');
  await p.click('#redo');
  assert.equal(await p.value('#chart-title'),'A revision');
  await p.click('#start-again');
  assert.notEqual(await p.value('#chart-title'),'A revision');
  await p.goto(await p.eval('location.href'));
  await p.waitFor("document.body.classList.contains('ready')");
  assert.notEqual(await p.value('#chart-title'),'A revision');
});
test('refused storage gives a warning and cancels beforeunload',async()=>{
  await p.eval("window.originalSet=Storage.prototype.setItem");
  await p.eval("Storage.prototype.setItem=()=>{throw Error('refused')}");
  await p.type('#chart-title','Needs a file');
  assert.ok(await p.eval("!window.dispatchEvent(new Event('beforeunload',{cancelable:true}))"));
  assert.match(await p.text('#storage-status'),/Save project/);
  await p.eval("Storage.prototype.setItem=window.originalSet");
  await p.click('#start-again');
});
test('redo exists for an edited title',async()=>{
  assert.ok(await p.eval("!!document.querySelector('#redo')"));
});
