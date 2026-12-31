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
