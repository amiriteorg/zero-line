import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {startBrowser,openPage,sleep} from './lib/person.mjs';
import {csv,collisions} from './proof/tools.mjs';

import {escapeHTML} from '../src/data.js';
import {writeSteps} from './proof/write-story.mjs';
import {stories,source} from './proof/story-examples.mjs';

const figures=[];
const browser=await startBrowser();
try{
  const editor=await openPage(browser,{panels:true,width:1280,height:800});
  await writeSteps(editor,stories[0],source);
  await editor.click('#story-start');
  const story=new TextDecoder().decode((await editor.download('#save-story')).bytes);
  assert.deepEqual(editor.errors,[]);
  assert.deepEqual(editor.outside(),[]);
  await editor.click('#story-done');
  await editor.click('#start-again');
  const p=await openPage(browser,{panels:true,printWidth:600});
  const example=title=>p.choose('#example',title);
  async function paste(headers,rows,kind){
    await p.type('#paste-data',[headers,...rows].map(row=>row.join('\t')).join('\n'));
    await p.click('#import-data');
    await p.choose('#kind',kind);
    await p.type('#source','Ember, CC BY 4.0');
  }
  async function finish(title,subtitle,description,footnote=''){
    await p.type('#chart-title',title);
    await p.type('#chart-subtitle',subtitle);
    await p.type('#description',description);
    if(footnote) await p.type('#footnote',footnote);
    if(!await p.eval("document.querySelector('#embed').open")) await p.click('#embed summary');
    const fragment=await p.value('#snippet');
    assert.ok(fragment.startsWith('<figure')&&fragment.includes(title));
    figures.push(fragment.replace(/^[ \t]+$/gm,''));
    console.log(figures.length,title);
  }

  const history=csv('wind-and-solar-by-year');
  assert.equal(+history.at(-1)[1],71);
  assert.equal(+history[0][1],11.8);
  await example('Wind and solar over time');
  await finish('Wind and solar supplied 71% of Danish electricity',
    'Share of electricity generation in eight European countries, 2000–2025',
    'Denmark rose from 11.8% to 71%. Germany was second among these eight in 2025, at 44.7%.');

  const map=csv('map-of-europe');
  assert.deepEqual(map.filter(row=>+row[1]>60).map(r=>r[0]).sort(),['Denmark','Lithuania','Luxembourg']);
  await example('Europe on a map');
  await p.click('#mapNames');
  await finish('Three countries cleared 60% from wind and solar',
    'Share of electricity generation across 40 European countries in 2025, %',
    'Denmark, Luxembourg and Lithuania led the group. The Netherlands came next with 46.1%.',
    'The three leaders were Denmark, Luxembourg and Lithuania.');

  const rising=csv('ten-years').sort((a,b)=>(b[2]-b[1])-(a[2]-a[1]));
  assert.equal(rising[0][0],'Luxembourg');
  assert.equal((rising[0][2]-rising[0][1]).toFixed(1),'49.3');
  await paste(['Country','2015','2025'],rising.slice(0,7),'Arrows');
  await p.click('#percent');
  await finish('Luxembourg gained 49.3 percentage points in a decade',
    'Wind and solar as a share of electricity generation, 2015–2025. The seven largest increases in the EU.',
    'Luxembourg rose from 15.2% to 64.5%. Lithuania and the Netherlands followed.');

  const water=csv('mix-2025').map(r=>[r[0],r[3],(100-r[3]).toFixed(1)]).sort((a,b)=>b[1]-a[1]);
  assert.deepEqual(water[0].slice(0,2),['Norway','89.9']);
  await paste(['Country','Hydro','All other sources'],water,'Stacked bars');
  await p.choose('#stackFocus','Hydro');
  await finish('Norway got nine tenths of its power from water',
    'Hydropower as a share of electricity generation in 2025',
    'Hydropower supplied 89.9% of electricity in Norway and 40% in Sweden. All six other countries were below 12%.');

  const denmark=csv('denmark-by-source');
  assert.equal(denmark.find(r=>+r[1]>+r[7])[0],'2014');
  await paste(['Year','Wind','Coal'],denmark.map(r=>[r[0],r[1],r[7]]),'Lines');
  await p.choose('#focus','Wind');
  await p.click('#annotations summary');
  await p.choose('#anchor','2014');
  await p.type('#note','Wind overtook coal');
  await finish('Wind passed coal in Denmark in 2014',
    'Electricity generation by source, terawatt-hours',
    'Wind generation climbed from 4.24 TWh in 2000 to 19.05 TWh in 2025, while coal fell from 16.67 to 0.82 TWh.');

  assert.equal(+denmark.at(-1)[2],4.5);
  assert.ok(denmark.slice(0,-1).every(r=>+r[2]<4.5));
  await paste(['Year','Wind','Solar'],denmark.slice(-11).map(r=>r.slice(0,3)),'Stacked columns');
  await finish('Danish solar power reached 4.5 TWh',
    'Electricity from wind and solar in Denmark, terawatt-hours',
    'Solar generation increased from 0.60 TWh in 2015 to 4.50 in 2025, while wind generation rose from 14.13 to 19.05.');

  const data=readFileSync('examples/from-a-danish-spreadsheet.csv','utf8');
  const output=data.split(/\r?\n/).filter(r=>r.startsWith('31-12')).map(line=>{
    const [day,number]=line.split(';');
    return [day.slice(-4),Number(number.replace('.','').replace(',','.'))];
  });
  assert.deepEqual(output.reduce((a,b)=>a[1]>b[1]?a:b),['2024',24297]);
  await paste(['Year','Generation'],output.slice(-6),'Bars');
  await finish('Wind and solar output fell from its 2024 peak',
    'Combined electricity generation in Denmark, gigawatt-hours',
    'Wind and solar produced 24,297 GWh in 2024 and 23,545 GWh in 2025.',
    'Total generation also fell, so the share from wind and solar rose.');

  const intensity=csv('carbon');
  const grams=name=>+intensity.find(r=>r[0]===name)[2];
  assert.ok(grams('Poland')>16*grams('Sweden'));
  await paste(['Country','Wind and solar, %','CO2 per kWh, g','Generation, TWh'],intensity,'Scatter plot');
  await finish('Poland emitted over 16 times as much CO2 per kWh as Sweden',
    'Both countries got a quarter of their power from wind and solar. Each circle shows one of 40 countries in 2025.',
    'Poland emitted 591 grams per kWh and Sweden 36. Both got about a quarter of their electricity from wind and solar.',
    'Circle area shows electricity generated. Poland emitted 591 g per kWh and Sweden 36 g.');

  const all=csv('all-countries');
  assert.deepEqual(all.sort((a,b)=>a[3]-b[3])[0].slice(0,4),['Albania','ALB','10.6','26']);
  await example('All countries');
  await p.choose('#sortBy','CO2 per kWh, g');
  await finish('Albania had the lowest emissions per kilowatt-hour',
    'Electricity generation in 40 countries in 2025. The lines show the share from wind and solar.',
    'Albania recorded 26 grams of carbon dioxide per kWh. Iceland and Norway each recorded 28.');
  assert.deepEqual(p.errors,[]);
  assert.deepEqual(p.outside(),[]);

  const gallery=`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'">
<title>How Europe makes electricity</title>
<style>
body{margin:0 auto;padding:32px 0;max-width:680px;background:#fff;color:#161b23}
h1{font:700 clamp(32px,5vw,47px)/1.07 Georgia,serif;letter-spacing:-.03em;margin:0 20px 24px}
button{font:600 16px system-ui;cursor:pointer;background:transparent;color:inherit;padding:12px 20px;border:0;text-decoration:underline;text-underline-offset:4px}
#read{margin-bottom:20px;text-align:left}
dialog{background:#0b0b0d;color:white;border:0;padding:0;width:100%;height:100dvh;max-width:100%;max-height:100dvh}
iframe{display:block;width:100%;height:calc(100% - 48px);border:0}
body:has(dialog[open]){overflow:hidden}
@media print{dialog,#read{display:none}}
main>figure.zero-line{margin:0 0 28px;border-top:1px solid #89939d;break-inside:avoid}
@media(max-width:500px){body{padding:22px 0}h1{margin-inline:12px}}
@media(prefers-color-scheme:dark){body{background:#171b21;color:#f1f3f5}}
@media print{body{padding:0}figure output,.reader .row{display:none!important}}
</style>
<main><h1>How Europe makes electricity</h1>
<button id="read" aria-haspopup="dialog">Read the story · How wind overtook coal in Denmark</button>
<dialog aria-label="How wind overtook coal in Denmark">
<button id="close">Close story</button>
<iframe title="Wind, coal and solar in Denmark" srcdoc="${escapeHTML(story)}"></iframe>
</dialog>
<script>
const story=document.querySelector('dialog');
document.querySelector('#read').onclick=()=>story.showModal();
document.querySelector('#close').onclick=()=>story.close();
</script>
${figures.join('\n')}
</main></html>
`;
  writeFileSync('examples/gallery.html',gallery);
  mkdirSync('out/gallery',{recursive:true});
  for(const width of [1280,390]){
    const page=await openPage(browser,{url:pathToFileURL(resolve('examples/gallery.html')).href,width,height:960});
    await page.waitFor("document.querySelectorAll('figure[data-ready]').length===9");
    await sleep(350);
    assert.equal(await page.eval('document.documentElement.scrollWidth'),width);
    assert.ok(await page.eval("document.querySelector('.reader .scroll').scrollWidth===document.querySelector('.reader .scroll').clientWidth"),'All four columns fit at '+width);
    assert.ok(await page.eval(`(()=>{
      const cells=[...document.querySelectorAll('.reader tbody th')];
      const name=cells.find(c=>c.textContent==='Luxembourg');
      return name.offsetHeight===cells[0].offsetHeight;
    })()`),'Luxembourg stays on one line');
    writeFileSync('out/gallery/'+width+'-0.png',await page.screenshot());
    await page.click('#read');
    await page.waitFor(`document.querySelector('iframe').contentDocument.querySelector('.story')?.dataset.ready==='true'`);
    await sleep(250);
    assert.equal(await page.eval(`document.querySelector('iframe').contentDocument.querySelector('h2').textContent`),stories[0].steps[0].title);
    writeFileSync('out/gallery/'+width+'-story.png',await page.screenshot());
    await page.click('#close');
    for(let i=0;i<9;i++){
      const {boxes,w,h}=await page.eval(`(()=>{
        const f=document.querySelectorAll('figure')[${i}];
        f.scrollIntoView({block:'start'});
        const svg=f.querySelector('.image>svg');
        if(!svg) return {boxes:[]};
        const boxes=[...svg.querySelectorAll('text')].map(t=>{
          const {x,y,width,height}=t.getBBox();
          return {x,y,right:x+width,bottom:y+height,label:t.textContent};
        });
        return {boxes,w:svg.viewBox.baseVal.width,h:svg.viewBox.baseVal.height};
      })()`);
      assert.deepEqual(collisions(boxes,w,h),[],width+'px figure '+(i+1));
      await sleep(100);
      writeFileSync('out/gallery/'+width+'-'+(i+1)+'.png',await page.screenshot());
    }
    assert.deepEqual(page.errors,[]);
    assert.deepEqual(page.outside(),[]);
    console.log(width+' px, wind story and nine exports with no label collisions, overflow, network requests or errors');
  }
}finally{
  await browser.close();
}
