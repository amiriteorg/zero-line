import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {size} from './tools.mjs';
import {stories,source} from './story-examples.mjs';

const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const folder='out/stories-'+engine+'/';
const {check,done}=checker('Offline stories · '+engine);
const b=await startBrowser();
const q=s=>'document.querySelector('+JSON.stringify(s)+')';
const shot=async(p,name)=>save(folder+name+'.png',await p.screenshot());

async function write(p,{name,night,steps}){
  if(await p.eval('document.documentElement.classList.contains("dark")')!==night) await p.click('#switch-paper');
  for(const [i,s] of steps.entries()){
    if(i){
      await p.click('#story-start');
      await p.click('#add-step');
      await p.click('#story-done');
    }
    if(s.data){
      await p.type('#paste-data',s.data);
      await p.click('#import-data');
      await p.type('#source',source);
      await p.type('#chart-subtitle',s.subtitle);
    }
    await p.choose('#kind',s.kind);
    if(s.colors){
      if(!await p.eval(q('#colour-settings')+'.open')) await p.click('#colour-settings summary');
      for(const [j,color] of s.colors.entries()) await p.type('#color-'+(j+1),color);
    }
    await p.type('#description',s.description);
    if(s.highlight) await p.choose('#highlight',s.highlight);
    await p.click('#story-start');
    await p.type('#step-title',s.title);
    await p.type('#step-sentence',s.sentence);
    if(s.year) await p.choose('#step-year',String(s.year));
    if(i===steps.length-1) await shot(p,name+'-editor');
    await p.click('#story-done');
  }
  await p.click('#story-start');
  await p.click('#earlier');
  check(await p.value('#step-list')==='1'&&await p.value('#step-title')===steps[2].title,name+' moves the whole step');
  await p.click('#later');
  await p.click('#remove-step');
  await p.click('#story-done');
  await p.click('#undo');
  check(await p.value('#chart-title')===steps[2].title,name+' undo recovers removed step');
  await p.click('#story-start');
  await p.click('#read-story');
  await p.waitFor(q('.story')+'.dataset.ready==="true"');
  check(await p.text('.story h2')===steps[0].title,name+' preview starts at the beginning');
  await p.click('.meterbar button');
  const json=await p.download('#save-project');
  const project=save(folder+name+'.json',json.bytes);
  await p.click('#start-again');
  check(await p.text('#story-start')==='Story',name+' start again clears the story');
  await p.setFiles('#project-file',[resolve(project)]);
  await p.waitMessage('Project opened');
  await p.click('#story-start');
  check(await p.value('#step-list')==='2'&&await p.value('#step-sentence')===steps[2].sentence,name+' editable project restores current step');
  await p.choose('#step-list','1 · '+steps[0].title);
  check(await p.value('#step-sentence')===steps[0].sentence&&await p.value('#kind')==='bars',name+' first chart and sentence survive editing later charts');
  await p.click('#story-done');
  await p.click('#quick-export');
  const file=await p.download('[data-run=html]');
  const html=new TextDecoder().decode(file.bytes);
  const bytes=Buffer.byteLength(html.replace(/<script type="application\/json">.*?<\/script>/s,'').replace(/<style>@font-face.*?<\/style>/s,''));
  check(file.name==='story.html'&&bytes<=120000,name+' story in one file under 120 KB without font and data blocks',bytes+' bytes');
  check(!html.includes('"original":')&&!html.includes('"corrections":')&&!html.includes('"excluded":'),name+' keeps editing history private');
  return save(folder+name+'.html',file.bytes);
}

const index=q('.story')+'.dataset.step';
async function settled(p,n){
  const card=q('.chapter:nth-child('+n+')');
  await p.waitFor(index+'==="'+n+'" && Math.abs('+card+'.offsetTop-'+q('.pages')+'.scrollTop)<1');
  await sleep(180);
}
async function inspect(p,n,s){
  const card='.chapter:nth-child('+n+')';
  const geometry=await p.eval(`(()=>{
    const leaf=${q(card+' .leaf')};
    const box=leaf.getBoundingClientRect();
    const pages=${q('.pages')}.getBoundingClientRect();
    const style=getComputedStyle(leaf);
    return [box.top-pages.top,pages.bottom-box.bottom,leaf.scrollWidth,style.opacity,style.visibility];
  })()`);
  check(geometry[0]>=-1&&geometry[1]>=-1&&geometry[2]<=390&&geometry[3]==='1'&&geometry[4]==='visible','step '+n+' fits the phone',geometry.join(', '));
  check(await p.text(card+' h2')===s.title&&await p.text(card+' .sentence')===s.sentence&&
    await p.text(card+' .context')===s.subtitle&&await p.text(card+' .credit')==='Source: '+source&&
    await p.text('.year')===String(s.year??''),'headline, sentence, units, year and source · '+s.title);
  await p.click('.data');
  check(await p.text('dialog p')===s.description&&await p.eval(q(card+' .figure')+'.getAttribute("aria-label")')===s.description,s.title+' · chart description and accessible data');
  const rows=await p.eval('[...document.querySelectorAll("dialog tbody tr")].map(r=>[...r.cells].map(c=>c.textContent))');
  const expected=s.data.split('\n').slice(1).map(row=>row.replaceAll('%',' %').split(','));
  check(JSON.stringify(rows)===JSON.stringify(expected),s.title+' · all '+expected.length+' source rows in the reader table',rows.at(-1).join(', '));
  await p.click('dialog button');
}
const pixels=n=>q('.chapter:nth-child('+n+') canvas')+'.toDataURL()';

async function swipe(p,forward,name,images){
  const touch=(type,y)=>p.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{id:1,x:214,y}]:[]});
  const y=i=>forward?724-31*i:104+31*i;
  const from=forward?1:2;
  const to=forward?2:1;
  await touch('touchStart',y(0));
  for(let i=1;i<=20;i++){
    await touch('touchMove',y(i));
    await sleep(20);
    if(i===8){
      await sleep(100);
      check(await p.eval(index)===String(from)&&await p.eval(pixels(from))!==images[from-1],name+' picture follows the finger before release from step '+from);
    }
    if(forward&&[8,12,16].includes(i)) await shot(p,name+'-scroll-'+i);
  }
  await sleep(150);
  await touch('touchEnd');
  await settled(p,to);
  check(await p.eval(pixels(to))===images[to-1],name+' thumb scroll restores step '+to);
}

async function reduced(path,{name,steps},images,p){
  // Chrome exposes the OS preference. The other drivers have no media
  // override, so also exercise that branch in an instrumented local copy.
  let r=p;
  if(engine==='chrome'){
    await p.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  }else{
    const shim='<script>const media=window.matchMedia.bind(window);window.matchMedia=q=>media(q.includes("prefers-reduced-motion")?"all":q)</script>';
    const html=readFileSync(path,'utf8').replace('<body>','<body>'+shim);
    const copy=save(folder+name+'-motion-preference.html',html);
    r=await openPage(b,{url:pathToFileURL(copy).href,width:390,height:844});
  }
  await r.waitFor('!!document.querySelector(".story.stills")');
  for(const [i,s] of steps.entries()){
    if(i) await r.click('.next');
    await settled(r,i+1);
    const card='.chapter:nth-child('+(i+1)+')';
    const before=await r.eval(pixels(i+1));
    await r.eval(q('.pages')+'.scrollBy(0,142)');
    await sleep(150);
    const still=await r.eval(pixels(i+1));
    check(before===images[i]&&still===before&&await r.text(card+' .sentence')===s.sentence&&
      await r.eval('[...document.querySelectorAll(".leaf")].every(e=>getComputedStyle(e).transform==="none"&&getComputedStyle(e).visibility==="visible"&&getComputedStyle(e).opacity==="1")'),
      s.title+' · reduced motion keeps the finished drawing and sentence');
    await shot(r,name+'-still-'+(i+1));
  }
  if(r!==p) await r.close();
  else await p.send('Emulation.setEmulatedMedia',{features:[]});
}
async function read(path,{name,steps}){
  const p=await openPage(b,{url:pathToFileURL(path).href,width:390,height:844});
  try{
    const images=[];
    for(const [i,s] of steps.entries()){
      const n=i+1;
      if(i) await p.click('.next');
      await settled(p,n);
      await shot(p,name+'-390-'+n);
      await inspect(p,n,{...s,data:s.data||steps[0].data});
      images.push(await p.eval(pixels(n)));
    }
    await p.click('.back');
    await settled(p,2);
    check(await p.eval(pixels(2))===images[1],name+' back recovers identical pixels');
    await size(p,844,390);
    await sleep(350);
    await shot(p,name+'-landscape');
    check(await p.eval(index)==='2'&&await p.text('.chapter:nth-child(2) h2')===steps[1].title,name+' landscape keeps the current step');
    await size(p,390,844);
    await settled(p,2);
    check(await p.eval(pixels(2))===images[1],name+' rotating back restores the picture');
    await p.key('ArrowLeft');
    await settled(p,1);
    check(await p.eval(pixels(1))===images[0],name+' left arrow restores opening picture');
    if(b.fingers==='scroll'){
      await p.send('Emulation.setTouchEmulationEnabled',{enabled:true});
      await swipe(p,true,name,images);
      await swipe(p,false,name,images);
      await p.send('Emulation.setTouchEmulationEnabled',{enabled:false});
    }
    await size(p,1280,800);
    for(let n=1;n<=steps.length;n++){
      if(n>1) await p.key('ArrowRight');
      await settled(p,n);
      await shot(p,name+'-1280-'+n);
    }
    await p.click('.next');
    await settled(p,1);
    check(await p.text('.counter')==='1 / 3',name+' Read again returns to the first step');
    await size(p,390,844);
    await reduced(path,{name,steps},images,p);
    check(!p.outside().length&&!p.errors.length,name+' reader stays offline without script errors',p.errors.join(', '));
  }catch(error){
    await shot(p,name+'-failed');
    console.error(p.errors,await p.eval('['+index+','+q('.pages')+'.scrollTop]'));
    throw error;
  }finally{
    await p.close();
  }
}
async function phoneEditor(p){
  await p.click('#start-again');
  await p.choose('#example','All countries');
  await size(p,390,844);
  await p.waitFor('["#settings-panel","#data-panel"].every(id=>getComputedStyle(document.querySelector(id)).visibility==="hidden")');
  await p.click('#story-start');
  const copy='Years < 2025, </script><b>still text</b>';
  await p.type('#step-sentence',copy);
  await p.click('#add-step');
  await p.type('#step-title','A second look');
  await shot(p,'phone-editor');
  check(await p.eval('document.documentElement.scrollWidth===390&&document.querySelector("#story-editor").scrollWidth<=document.querySelector("#story-editor").clientWidth'),'story editing fits a 390 px phone');
  const file=await p.download('#save-story');
  const url=pathToFileURL(save(folder+'long.html',file.bytes)).href;
  const r=await openPage(b,{url,width:390,height:844});
  try{
    check(await r.text('.sentence')===copy&&!await r.eval('!!document.querySelector("b")'),'punctuation and markup remain literal reader text');
    const extent=q('.chapter')+'.offsetHeight-'+q('.pages')+'.clientHeight';
    const scroll=q('.pages')+'.scrollTop';
    const depth=await r.eval(extent);
    check(depth>700,'long table has room for all rows beyond the first screen',depth+' extra px');
    await r.eval(scroll+'='+Math.round(depth*.44));
    await sleep(350);
    const before=await r.eval(scroll);
    await size(r,844,390);
    await sleep(280);
    const fraction=await r.eval(scroll+'/('+extent+')');
    check(before>100&&Math.abs(fraction-before/depth)<.01,'rotation preserves reading position within a long step',fraction);
    await size(r,390,844);
    await sleep(280);
    check(Math.abs(await r.eval(scroll)-before)<5,'return to portrait keeps the same table rows');
    await r.click('.next');
    await settled(r,2);
    check(await r.text('.chapter:nth-child(2) h2')==='A second look'&&!r.errors.length&&!r.outside().length,'long step navigates to the next headline offline');
  }finally{
    await r.close();
  }
}
try{
  const p=await openPage(b,{width:1280,height:800,panels:true});
  for(const story of stories){
    await p.click('#start-again');
    const path=await write(p,story);
    await read(path,story);
    await p.front();
  }
  await phoneEditor(p);
  check(!p.errors.length&&!p.outside().length,'editor stays offline without script errors',p.errors.join(', '));
  done();
}finally{
  await b.close();
}
