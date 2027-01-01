import {execFileSync} from 'node:child_process';
import {readFileSync,statSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {checker,save} from '../lib/node-io.mjs';
import {collisions} from './tools.mjs';

const root='out/sixth/gallery/';
const {check,done}=checker('Offline examples and stories');
const url=pathToFileURL('dist/gallery.html').href;
const b=await startBrowser();
const wide=process.env.GALLERY_SHEETS;
try{
  const path='dist/gallery.html';
  check(statSync(path).size<2000000,'under two million bytes',statSync(path).size);
  const staticFile=readFileSync(path,'utf8').replace(/<script>[\s\S]*?<\/script>/g,'');
  const disabled=save(root+'no-script.html',staticFile);
  const page=await openPage(b,{url:pathToFileURL(disabled).href,width:320,height:780});
  await page.eval('document.fonts.ready.then(()=>true)');
  const stills=await page.eval(`[...document.querySelectorAll('.static svg')].map(svg=>{
    const boxes=[...svg.querySelectorAll('text')].map(t=>{
      const {x,y,width,height}=t.getBBox();
      return {x,y,right:x+width,bottom:y+height,label:t.textContent};
    });
    return {boxes,w:svg.viewBox.baseVal.width,h:svg.viewBox.baseVal.height};
  })`);
  check(stills.length===12&&await page.eval('document.querySelectorAll("section").length===15&&document.querySelectorAll("section[data-names]").length===9&&document.body.scrollWidth<=320'),'nine examples and all twelve views work without scripts');
  for(const [i,{boxes,w,h}] of stills.entries()){
    const overlap=collisions(boxes,w,h);
    check(boxes.length&&!overlap.length,'print labels clear in view '+(i+1),JSON.stringify(overlap));
  }
  await page.close();
  const links=new Map();
  for(const width of [320,390,768,1440]){
    const height=width===320?800:width===390?844:width===768?1024:900;
    const p=await openPage(b,{url,width,height});
    await p.waitFor('document.documentElement.dataset.ready');
    const first=await p.eval('Number(document.documentElement.dataset.first)');
    check(first<1000&&await p.eval('document.querySelector("canvas").getContext("2d").getImageData(0,0,1,1).data[3]===255'),width+' first chart drawn in under one second',Math.round(first)+' ms');
    if(width===390){
      const start=await p.eval('document.querySelector("#life").offsetTop-document.querySelector("nav").offsetHeight');
      const offset=await p.eval('document.querySelector("#life").offsetHeight-document.querySelector("#life .stage").offsetHeight');
      const seek=async t=>{
        await p.eval('scrollTo(0,'+Math.round(start+t*offset)+')');
        await sleep(120);
        return p.eval('document.querySelector("#life canvas").toDataURL()');
      };
      const a=await seek(0),mid=await seek(.5),z=await seek(1);
      check(a!==mid&&mid!==z&&a!==z&&mid===await seek(.5),'scrolling back retraces the same halfway marks');
      await seek(0);
      // Centering a sticky button scrolls the reader to the next chapter.
      const next=await p.eval(`(()=>{
        const r=document.querySelector('#life .play').getBoundingClientRect();
        return [r.left+r.width/2,r.top+r.height/2];
      })()`);
      check(next[1]<height&&await p.text('#life .play')==='Next','Next is visible at the start without scrolling');
      await p.point(next);
      await p.waitFor('document.querySelector("#life input").value==="1000"');
      check((await p.text('#life h2')).startsWith('Less than half'),'Next plays through to the comparison');
    }
    await p.waitFor('document.querySelectorAll("section.mounted").length===15');
    const ids=await p.eval('[...document.querySelectorAll("section[data-names]")].map(s=>s.id)');
    for(const mode of ['paper','night']){
      if(await p.eval('document.documentElement.dataset.night')!==String(mode==='night')) await p.click('#theme');
      const prefix=root+width+'-'+mode+'-';
      if(wide){
        const {data}=await p.send('Page.printToPDF',{printBackground:true,paperWidth:8.27,paperHeight:11.69});
        const pdf=save(prefix+'print.pdf',Buffer.from(data,'base64'));
        execFileSync('pdftoppm',['-scale-to','320','-png',pdf,prefix+'print']);
      }
      const errors=[];
      for(const [i,id] of ids.entries()){
        const select='#'+id;
        await p.eval('(()=>{document.querySelector("'+select+'").scrollIntoView();scrollBy(0,-document.querySelector("nav").offsetHeight)})()');
        await sleep(45);
        const story=await p.eval('document.querySelector("'+select+'").classList.contains("story")');
        const states=story?[0,500,1000]:[500,1000];
        for(const v of states){
          await p.eval(`new Promise(resolve=>{
            const slider=document.querySelector('${select} input');
            slider.value=${v};
            slider.dispatchEvent(new Event('input'));
            requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)));
          })`);
          const bad=await p.eval(`(()=>{
            const root=document.querySelector('${select}');
            const rect=s=>root.querySelector(s).getBoundingClientRect();
            const p=rect('canvas'),text=rect('.words'),controls=rect('.transport');
            return document.body.scrollWidth>innerWidth||p.bottom>controls.top+1||
              (text.right>p.left+1&&text.bottom>p.top+1);
          })()`);
          if(bad) errors.push(id+' '+v);
          if(wide||width===1440&&mode==='paper'&&i===0||width===390&&mode==='night'&&i===2){
            save(prefix+id+'-'+v+'.png',await p.screenshot());
          }
          if(width===390&&mode==='paper'&&v!==500){
            const href=await p.eval('document.querySelector("'+select+' .use").href');
            links.set(href,await p.text(select+' h2'));
          }
        }
      }
      check(!errors.length,width+' '+mode+' chart, headline and controls stay separate',errors.join());
    }
    check(!p.errors.length&&!p.outside().length,width+' offline, no script errors',p.errors.join());
    await p.close();
  }
  check(links.size===12,'all twelve views have distinct editor links');
  for(const [href,title] of links){
    const p=await openPage(b,{url:href,width:1280,height:800});
    await p.waitFor('document.body.classList.contains("ready")');
    const project=JSON.parse(new TextDecoder().decode((await p.download('#save-project')).bytes));
    const story=['life','quakes','carbon'].some(id=>href.includes('example='+id+','));
    check(project.title===title&&project.table.rows.length&&!!project.story===story&&!p.errors.length&&
      await p.eval('!!document.querySelector("#preview canvas")&&!localStorage.getItem("zero-line/current/v1")'),'editable data for '+title,p.errors.join());
    await p.close();
  }
  const editor=await openPage(b,{width:1280,height:800});
  await editor.click('#gallery');
  await editor.waitFor('document.documentElement.dataset.ready');
  // The link is already visible. Scrolling it to the centre would also
  // advance the story, changing which step the editor should open.
  await editor.eval('scrollTo(0,document.querySelector("#life").offsetTop-document.querySelector("nav").offsetHeight)');
  await sleep(180);
  const link=await editor.eval(`(()=>{
    const r=document.querySelector('#life .use').getBoundingClientRect();
    return [r.left+r.width/2,r.top+r.height/2];
  })()`);
  await editor.point(link);
  await editor.waitFor('document.body.classList.contains("ready")');
  check(await editor.value('#kind')==='rank'&&await editor.eval('JSON.parse(localStorage.getItem("zero-line/current/v1")).options.kind==="lines"'),'round trip from editor preserves previous project');
  await editor.click('#undo');
  check(await editor.value('#kind')==='lines','undo returns to work from before the example');
}finally{
  await b.close();
}
done();
