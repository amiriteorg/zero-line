import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';

const b=await startBrowser();
const url=pathToFileURL('dist/gallery.html').href;
const {check,done}=checker('First impression, room for the plot and reader selection');
const chrome=(process.env.ZERO_LINE_BROWSER||'chrome')==='chrome';
try{
  const p=await openPage(b,{url,width:1280,height:800});
  await p.waitFor('document.documentElement.dataset.ready');
  await p.eval('scrollTo(0,document.querySelector("#life").offsetTop-document.querySelector("nav").offsetHeight)');
  const first='document.querySelector("#life canvas")';
  const moving=()=>p.eval(`new Promise(resolve=>{
    const canvas=${first};
    const before=canvas.toDataURL();
    setTimeout(()=>resolve(canvas.toDataURL()!==before),300);
  })`);
  check(await moving(),'opening rank chart moves on its own');
  await p.waitFor('document.querySelectorAll("section.mounted").length===15');
  await p.eval('document.fonts.ready.then(()=>true)');
  if(await p.eval('document.documentElement.dataset.night==="true"')) await p.click('#theme');
  const metrics=await p.eval(`[...document.querySelectorAll('section[data-names]')].map(s=>{
    const box=s.querySelector('canvas').getBoundingClientRect();
    const style=getComputedStyle(s);
    return [s.id,box.width,box.height,style.backgroundColor,style.getPropertyValue('--dark')];
  })`);
  check(metrics.every(([,w,h])=>w>=1280*.62&&h>=800*.75),'each desktop plot uses at least 62% width and 75% height',metrics.map(([id,w,h])=>id+' '+w+' × '+h).join(', '));
  check(new Set(metrics.map(r=>r[3])).size===9&&metrics.filter(r=>r[4].trim()==='1').length===3,'nine papers including three dark ones');
  await sleep(2700);
  save('out/after/opening.png',await p.screenshot());
  check(!await moving(),'opening settles on the published result');
  const point=await p.eval(`(()=>{
    const r=${first}.getBoundingClientRect();
    return [r.left+.91*r.width,r.top+50];
  })()`);
  await p.point(point);
  const name=()=>p.eval(first+'.getAttribute("aria-label")');
  check((await name()).includes('Following Switzerland.'),'point at the leading country to follow its line',await name());
  save('out/after/selected.png',await p.screenshot());
  await p.eval(first+'.focus()');
  await p.key('ArrowRight');
  check((await name()).includes('Following Türkiye.'),'keyboard selects the next country',await name());
  await p.key('ArrowLeft');
  const href=await p.eval('document.querySelector("#life .use").href');
  const editor=await openPage(b,{url:href,width:1280,height:800});
  await editor.waitFor('document.body.classList.contains("ready")');
  const project=JSON.parse(new TextDecoder().decode((await editor.download('#save-project')).bytes));
  check(project.options.highlight==='Switzerland'&&project.story.steps[1].options.highlight==='Switzerland','selected country opens in both editable steps');
  await editor.close();
  await p.front();
  for(const id of ['life','quakes','carbon']){
    const coords=[];
    for(const pos of [0,.5,1,.5,0]){
      await p.eval(`(()=>{
        const section=document.getElementById('${id}');
        const travel=section.offsetHeight-section.querySelector('.stage').offsetHeight;
        scrollTo(0,section.offsetTop-document.querySelector('nav').offsetHeight+travel*${pos});
      })()`);
      // Read progress after the scroll handler and its scheduled canvas paint.
      await p.eval('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
      coords.push(await p.eval(`(()=>{
        const section=document.getElementById('${id}');
        const box=section.querySelector('canvas').getBoundingClientRect();
        return [box.top,box.bottom,Number(section.querySelector('input').value)];
      })()`));
    }
    check(coords.every(([top,bottom])=>Math.abs(top-coords[0][0])<2&&top>=53&&bottom<=800)&&
      coords[0][2]===0&&coords[2][2]===1000&&coords[4][2]===0&&
      [coords[1],coords[3]].every(([, ,value])=>value>480&&value<520),
      id+' stays on screen in both directions',JSON.stringify(coords));
  }
  if(chrome){
    await p.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await p.goto(url);
    await p.waitFor('document.querySelectorAll("section.mounted").length===15');
    await p.eval('document.fonts.ready.then(()=>true)');
    await sleep(200);
    check(await p.eval('matchMedia("(prefers-reduced-motion: reduce)").matches')&&!await moving(),'reduced motion stays still');
  }
  check(!p.errors.length&&!p.outside().length,'clean offline page',p.errors.join());
}finally{await b.close()}
done();
