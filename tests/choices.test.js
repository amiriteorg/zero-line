import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {startBrowser,openPage} from '../scripts/lib/person.mjs';
import {file,tags} from '../scripts/proof/tools.mjs';

let browser,p;
before(async()=>{
  browser=await startBrowser();
  p=await openPage(browser,{width:1280,height:800,panels:true,printWidth:600});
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
test('language follows the month and number conventions and travels into exports',async()=>{
  await paste('Måned;Salg\nmaj 2024;1234,5\nokt 2024;2100,5');
  assert.equal(await p.value('#language'),'da');
  await p.type('#source','Fonds');
  for(const [language,month,amount,source,search] of [
    ['Danish','maj','2.100,5','Kilde','Find en række'],
    ['German','Mai','2.100,5','Quelle','Zeile suchen'],
    ['French','mai','2 100,5','Source','Rechercher une ligne'],
    ['Spanish','may','2.100,5','Fuente','Buscar una fila'],
    ['English','May','2,100.5','Source','Find a row']
  ]){
    await p.choose('#language',language);
    const svg=await file(p);
    for(const word of [month+' 2024',amount,source+': Fonds']) assert.ok(svg.includes(word),word);
    await p.choose('#kind','Reader table');
    assert.ok((await file(p,'html')).includes('placeholder="'+search+'"'));
    await p.choose('#kind','Lines');
  }
});
test('long bar charts offer a labelled top twenty or the reader table',async()=>{
  await paste('Town,Count\n'+Array.from({length:200},(_,i)=>'Area '+i+','+(200-i)).join('\n'));
  assert.match(await p.text('#chart-options'),/200/);
  await p.click('#first20');
  const svg=await file(p);
  assert.equal(tags(svg,'rect','bar').length,20);
  assert.match(svg,/and 180 more/i);
  await p.click('#use-table');
  assert.equal(await p.value('#kind'),'table');
});
test('fit preview states its scale and switches to actual size',async()=>{
  await p.click('#start-again');
  await p.click('[data-width="900"]');
  const width=()=>p.eval("document.querySelector('#preview svg').getBoundingClientRect().width");
  const actual=await width();
  assert.ok(actual<900&&actual>500);
  assert.match(await p.text('#fit'),new RegExp(Math.round(actual/9)+'%'));
  await p.click('#fit');
  assert.equal(await width(),900);
  await p.click('#fit');
  assert.equal(await width(),actual);
});
test('refused input clears the previous report and preserves the chart',async()=>{
  await paste('Name,Cost\nTaxi,$12.50\nSleep,unknown');
  const svg=await file(p);
  assert.match(await p.text('#import-report'),/unknown/);
  await p.type('#paste-data','<html>');
  await p.click('#import-data');
  assert.equal(await p.text('#import-report'),'');
  assert.match(await p.text('#message'),/previous chart/i);
  assert.equal(await file(p),svg);
});
test('long lists of identical types collapse below exceptions',async()=>{
  await paste('City,'+Array.from({length:26},(_,i)=>'Area '+i).join(',')+'\nHill,'+Array(26).fill('3').join(','));
  const summary=await p.text('#import-report');
  assert.match(summary,/City as text.*26 columns of numbers/);
  assert.ok(summary.length<80);
});
