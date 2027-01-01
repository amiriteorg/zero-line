import {readFileSync} from 'node:fs';
import {after,before,test} from 'node:test';
import assert from 'node:assert/strict';
import {startBrowser,openPage} from '../scripts/lib/person.mjs';
import {readProject} from '../src/project.js';
import {file} from '../scripts/proof/tools.mjs';

let browser,p;
before(async()=>{
  browser=await startBrowser();
  p=await openPage(browser,{width:1280,height:800,panels:true,printWidth:600});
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
test('suggestions explain the first column and respect explicit choices',async()=>{
  await p.click('#start-again');
  for(const [text,kind,reason] of [
    ['Year,A\n2000,1\n2025,2','lines',/year/i],
    ['Answer,Share\nYes,70\nNo,30','bars',/name|categor/i],
    ['Name,Before,After\nA,2,3\nB,4,7','grouped',/two/i]
  ]){
    await paste(text);
    assert.equal(await p.value('#kind'),kind);
    assert.match(await p.text('#message'),reason);
  }
  await p.choose('#kind','Connected dots');
  await paste('Name,Past,Now\nA,3,7\nB,2,1');
  assert.equal(await p.value('#kind'),'dots');
  await paste(readFileSync('examples/ten-years.csv','utf8'));
  assert.equal(await p.value('#kind'),'dots');
});
test('ambiguous slash dates can be swapped with one click',async()=>{
  await p.click('#start-again');
  await paste('Day,Sales\n1/2/2025,12\n3/2/2025,18');
  assert.match(await p.text('#import-report'),/day first/i);
  await p.click('#swap-date');
  assert.equal((await project()).table.rows[0][0],'2025-01-02');
});
test('explain numeric units and rejected cells',async()=>{
  await paste('Item,Cost\nTaxi,$12.50\nSleep,unknown');
  assert.match(await p.text('#import-report'),/Cost.*number.*\$/);
  assert.match(await p.text('#import-report'),/row 3.*unknown/);
});
test('transposing clears obsolete note targets and saves a readable project',async()=>{
  await p.click('#start-again');
  await p.click('#annotations summary');
  await p.choose('#anchor','2025');
  await p.type('#note','Last year');
  await p.click('#transpose');
  const saved=readProject(await file(p,'save-project'));
  assert.ok(!saved.options.note);
});
test('fold either panel and see a full 900 px preview',async()=>{
  await p.click('#start-again');
  await p.click('[data-width="900"]');
  await p.click('#show-data');
  await p.click('#show-settings');
  assert.ok(await p.eval("document.querySelector('.stage').clientWidth>=900&&document.querySelector('.stage').scrollWidth===document.querySelector('.stage').clientWidth"));
  await p.click('#show-data');
  await p.click('#show-settings');
});
test('long input names fit, and many lines invite a single highlight',async()=>{
  await paste('Answer,Count\nA long answer to a short survey,12\nNo,4');
  assert.ok(await p.eval("document.querySelector('[data-cell]').scrollWidth<=document.querySelector('[data-cell]').clientWidth"));
  const names=Array.from({length:25},(_,i)=>'Area '+i);
  await paste(['Year,'+names.join(','),'2024,'+names.map((_,i)=>i).join(','),'2025,'+names.map((_,i)=>i*2).join(',')].join('\n'));
  assert.match(await p.text('#chart-options'),/too many/i);
  await p.click('#single-focus');
  assert.equal(await p.value('#focus'),'1');
});
test('all reader table charts fit at 600 px with readable contrast',async()=>{
  await p.click('#start-again');
  await p.click('[data-width="600"]');
  await p.choose('#example','All countries');
  await p.click('.all');
  const results=await p.eval(`(()=>{
    const box=document.querySelector('.reader .scroll');
    const light=s=>.05+s.match(/\\d+/g).slice(0,3).reduce((sum,v,i)=>{
      const x=v/255;
      return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    },0);
    const ratios=[...box.querySelectorAll('td[data-col="3"]')].map(e=>{
      const s=getComputedStyle(e);
      const ratio=light(s.color)/light(s.backgroundColor);
      return Math.max(ratio,1/ratio);
    });
    return [box.scrollWidth-box.clientWidth,Math.min(...ratios)];
  })()`);
  assert.equal(results[0],0);
  assert.ok(results[1]>=4.5,results.join());
  await p.type('#source','');
  assert.ok(!(await p.text('.reader')).includes('Source:'));
});
test('a 390 px article shows the complete sparkline next to both measurements',async()=>{
  await p.choose('#example','All countries');
  await p.choose('#sortBy','CO2 per kWh, g');
  await p.eval("document.querySelector('#preview').style.width='390px'");
  assert.ok(await p.eval(`(()=>{
    const box=document.querySelector('.reader .scroll');
    const names=[...box.querySelectorAll('tbody th')];
    const lux=names.find(c=>c.textContent==='Luxembourg');
    return (lux&&lux.offsetHeight===names[0].offsetHeight)&&box.scrollWidth===box.clientWidth&&box.querySelector('svg').getBoundingClientRect().width>=80;
  })()`),'Table should fit with a legible trend column');
  await p.click('[data-width="600"]');
});
test('chart groups remember their state and hide unrelated choices',async()=>{
  await paste('Year,Weight\n2020,2 kg\n2021,100 g');
  assert.match(await p.text('#import-report'),/Weight converted to g/);
  await p.choose('#kind','Lines');
  const groups=()=>p.eval("[...document.querySelectorAll('#settings-panel > details')].map(e=>e.id)");
  assert.deepEqual(await groups(),['shown','words','looks','annotations','accessibility','save']);
  await p.click('#words > summary');
  await p.goto(await p.eval('location.href'));
  await p.waitFor("document.body.classList.contains('ready')");
  assert.equal(await p.eval("document.querySelector('#words').open"),false);
  await p.click('#words > summary');
  await p.choose('#kind','Reader table');
  assert.ok(await p.eval("['annotations','pictures','colour-settings'].every(id=>document.getElementById(id).hidden)"));
});

test('phone header keeps project controls in one menu',async()=>{
  await p.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  assert.ok(await p.eval("document.querySelector('header').offsetHeight<70&&!document.querySelector('#save-project').offsetWidth"));
  const restored=await openPage(browser,{width:390,height:844});
  assert.equal(await restored.eval("document.querySelector('#preview').offsetWidth"),320);
  await p.front(); // a page behind another one gets a click late or never
  await p.click('#menu');
  assert.ok(await p.eval("document.querySelector('#save-project').offsetWidth>0"));
});
