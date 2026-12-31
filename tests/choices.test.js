import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {startBrowser,openPage} from '../scripts/lib/person.mjs';
import {file,tags} from '../scripts/proof/tools.mjs';

let browser,p;
before(async()=>{
  browser=await startBrowser();
  p=await openPage(browser,{width:1280,height:800});
});
after(async()=>{
  await browser.close();
  assert.deepEqual(p.errors,[]);
  assert.deepEqual(p.outside(),[]);
});
async function paste(data){
  await p.click('#start-again');
  await p.type('#paste-data',data);
  await p.click('#import-data');
}

test('years across the table compare both endpoints and swap to lines',async()=>{
  await paste('Name,2019,2020,2021\nNorth,10,8,7\nSouth,9,10,11');
  assert.equal(await p.value('#kind'),'arrows');
  assert.match(await file(p),/2019 → 2021/);
  await p.choose('#kind','Bars');
  assert.match(await file(p),/>2021</);
  await p.choose('#metric','2020');
  assert.match(await file(p),/>2020</);
  await p.click('#as-lines');
  assert.equal(await p.value('#kind'),'lines');
  assert.equal(tags(await file(p),'polyline','series').length,2);
});
test('different units and widely separated magnitudes suggest scatter',async()=>{
  for(const sample of ['Income,Years\nA,68000,80\nB,20000,90','Rent,Change\nA,$15,18%\nB,$14,11%','Height (m),Time (s)\nA,2,2\nB,4,3']){
    await paste('Country,'+sample);
    assert.equal(await p.value('#kind'),'scatter');
  }
});
test('Swiss groups parse, text-only measurements explain the first value',async()=>{
  await paste("Canton\tBudget\nZurich\t1'234'567\nBern\t987’654");
  assert.match(await file(p),/1,234,567/);
  await paste('City,Count\nHill,unknown\nIsle,reported');
  assert.match(await p.eval("document.querySelector('#preview').textContent"),/no numbers.*unknown/i);
});
