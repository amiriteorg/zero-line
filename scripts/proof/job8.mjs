import {pathToFileURL} from 'node:url';
import {proof,csv,size,file} from './tools.mjs';
import {sleep,startBrowser,openPage} from '../lib/person.mjs';
await proof(8,'Standalone and embedded charts',async({p,check,out})=>{
  const html=await file(p,'html');
  const bytes=Buffer.byteLength(html);
  check(bytes<=150000&&!/https?:\/\/(?!www.w3.org\/2000\/svg)|localStorage|sessionStorage|document\.cookie|indexedDB/.test(html),'single file at most 150 kB, no outside addresses or storage APIs',bytes+' bytes');
  const saved=pathToFileURL(out('lines.html',html)).href;
  await p.click('#embed summary');
  const charts=[];
  for(const [example,kind] of [
    [null,'Lines'],[null,'Area'],[null,'Small multiples'],['A decade of change','Bars'],[null,'Arrows'],
    ['Europe’s electricity mix','Stacked bars'],['Denmark by source','Stacked columns'],['Electricity and carbon','Scatter plot'],['All countries','Reader table'],['Europe on a map','Map']
  ]){
    if(example) await p.choose('#example',example);
    await p.choose('#kind',kind);
    charts.push(await p.value('#snippet'));
  }
  const article='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}article{max-width:900px;margin:auto}figure{margin-bottom:20px}</style><article>'+charts.join('')+'</article>';
  // Check in a new reader profile with none of the writer's recovery data.
  const b=await startBrowser();
  try{
    const url=pathToFileURL(out('article.html',article)).href;
    const reader=await openPage(b,{url});
    await checkArticle(reader,b,check,out,saved,html);
    check(!reader.errors.length&&!reader.outside().length,'reader had no errors or external requests',reader.errors.join('; '));
  }finally{await b.close()}
});

async function checkArticle(p,b,check,out,saved,html){
  const shot=async name=>out(name+'.png',await p.screenshot());
  await p.waitFor("document.querySelectorAll('figure[data-ready]').length===10");
  for(const w of [320,768,1280]){
    await size(p,w,900);
    await sleep(350);
    const issues=await p.eval(`(()=>{
      const column=document.querySelector('article').clientWidth;
      return [...document.querySelectorAll('figure')].flatMap((f,i)=>{
        const svg=f.querySelector('.image>svg');
        const fit=f.clientWidth===column&&f.scrollWidth===column&&f.scrollHeight<=f.clientHeight+1;
        const full=svg?svg.width.baseVal.value===column&&svg.getBoundingClientRect().height>=svg.viewBox.baseVal.height-.5:f.querySelector('.scroll').clientWidth<=column;
        const clipped=svg&&[...svg.querySelectorAll('text')].some(t=>{
          const b=t.getBBox();
          return b.x<0||b.y<0||b.x+b.width>column||b.y+b.height>svg.viewBox.baseVal.height;
        });
        return fit&&full&&!clipped?[]:[i+1];
      });
    })()`);
    check(!issues.length&&await p.eval('document.documentElement.scrollWidth===innerWidth'),w+' px, all ten examples fill their column with no clipping or sideways scroll',issues.join(','));
    await shot('article-'+w);
  }
  const denmark='figure:last-of-type [data-region="Denmark"]';
  const region=await p.rect(denmark);
  await p.point([region.left+region.width*.26,region.top+region.height*.48]);
  const legend=await p.text('figure:last-of-type .map-readout');
  check(legend?.includes('Denmark, 71.0'),'pointing to the article map reports Denmark and its measured share',legend);
  await p.goto(saved);
  await p.waitFor("document.querySelector('figure[data-ready]')");
  const r=await p.rect('svg');
  const at=await p.eval(`(()=>{
    const grid=document.querySelector('.grid').getBoundingClientRect();
    return [grid.right,grid.top+20];
  })()`);
  const verify=async()=>{
    const report=await p.text('.reading');
    return report.includes('2025')&&csv('wind-and-solar-by-year').at(-1).slice(1).every(v=>report.includes(v+' %'));
  };
  await p.point(at);
  check(r.width>0&&await verify(),'pointing shows 2025 and all eight percentages');
  await p.point([5,5]);
  if(process.env.ZERO_LINE_BROWSER==='webkit'){
    await p.eval(`document.querySelector('svg').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',clientX:${at[0]},clientY:${at[1]}}))`);
  }else{
    await p.send('Emulation.setTouchEmulationEnabled',{enabled:true});
    await p.touch(at);
  }
  check(await verify(),'touch reports the same eight values');
  check(await p.eval(`document.cookie===''&&localStorage.length===0&&sessionStorage.length===0`),'no cookies or web storage');
  if(!process.env.ZERO_LINE_BROWSER||process.env.ZERO_LINE_BROWSER==='chrome'){
    await p.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});
  }else{
    const dark=html.replace('<figure class="zero-line"','<figure style="color-scheme:dark" class="zero-line"');
    await p.goto(pathToFileURL(out('dark.html',dark)).href);
  }
  await p.waitFor("document.querySelector('figure[data-ready]')");
  await sleep(350);
  check(await p.eval("document.querySelector('svg rect')?.getAttribute('fill')==='#0b0b0d'"),'the downloaded article responds to dark mode');
  check(await p.eval(`new Set([...document.querySelectorAll('.series')].map(e=>e.getAttribute('stroke'))).size>1&&document.querySelectorAll('.name').length===8`),'dark chart keeps the highlight and all eight direct labels');
  await shot('dark');
  // Use a separate page for the deliberate browser policy violation.
  const blocked=html.replace("script-src 'unsafe-inline'", "script-src 'none'");
  const inert=await b.newPage(pathToFileURL(out('no-script.html',blocked)).href);
  check(!inert.requests.some(r=>/^https?:/.test(r.url))&&await inert.eval(`!document.querySelector('figure').dataset.ready&&document.querySelectorAll('svg .series').length===8&&document.querySelector('svg').textContent.includes('Denmark leads')&&document.querySelector('svg').textContent.includes('Ember')`),'scripts blocked, picture, title and source remain');
}
