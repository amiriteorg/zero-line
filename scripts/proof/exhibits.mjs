import {statSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {checker,save} from '../lib/node-io.mjs';

const {check,done}=checker('Second gallery');
const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const folder='out/seven/'+engine+'/';
const browser=await startBrowser();
const ids=['storms','income','ice','seats','power','daylight'];
const kinds=['globe','scatter','cycle','seats','locator','lines'];
const rows=[4103,11343,366,9,7,365];
const words=[['Equator'],['Central African Republic','2024','2022 · 18.82','2023 · 57.41'],['2012','3.34'],['717','Majority 359'],['France','Switzerland','Italy'],['20.47']];
try{
  const size=name=>statSync('dist/'+name+'.html').size;
  check(size('index')<2500000&&size('gallery')+size('atlas')<4000000,'editor and combined gallery budgets',[size('index'),size('gallery')+size('atlas')].join(', '));
  for(const [width,height] of [[390,844],[1280,800],[1440,900]]){
    const p=await openPage(browser,{url:pathToFileURL('dist/atlas.html').href,width,height});
    await p.waitFor('document.documentElement.dataset.ready');
    for(const mode of ['paper','night']){
      if((await p.text('#theme'))===(mode==='paper'?'Paper':'Night')) await p.click('#theme');
      for(const [i,id] of ids.entries()){
        await p.eval('document.querySelector("#'+id+'").scrollIntoView()');
        await sleep(120);
        const info=await p.eval(`(()=>{
          const s=document.getElementById('${id}'),bar=s.querySelector('input'),c=s.querySelector('canvas'),ctx=c.getContext('2d');
          const labels=[],text=ctx.fillText,arc=ctx.arc;
          let dots=0;
          ctx.fillText=function(t,...args){labels.push(t);return text.call(this,t,...args)};
          ctx.arc=function(...args){dots++;return arc.apply(this,args)};
          bar.value=1000;
          bar.dispatchEvent(new Event('input'));
          ctx.fillText=text;
          ctx.arc=arc;
          const boxes=['.words','canvas','.play','footer'].map(sel=>s.querySelector(sel).getBoundingClientRect());
          const [a,b,d,e]=boxes;
          return {words:labels.join(' '),dots,fit:boxes.every(r=>r.left>=-1&&r.top>=50&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1)&&b.width>=.62*innerWidth&&b.bottom<=d.top+1&&d.bottom<=e.top+1,coords:boxes.map(r=>[r.x,r.y,r.width,r.height])};
        })()`);
        const key=width+'-'+mode+'-'+id;
        const ok=info.fit&&words[i].every(s=>info.words.includes(s))&&(id!=='seats'||info.dots===717);
        check(ok,key+' fits with headline evidence',ok?'':JSON.stringify(info).slice(0,600));
        if(engine==='chrome'||process.env.ALL_PICTURES) save(folder+key+'.png',await p.screenshot());
      }
    }
    check(!p.errors.length&&!p.outside().length,width+' offline',JSON.stringify(p.errors));
    if(width===390&&!process.env.PICTURES_ONLY){
      for(const [i,id] of ids.entries()){
        await p.eval('document.querySelector("#'+id+' .use").click()');
        await p.waitFor('document.body.classList.contains("ready")');
        const result=await p.eval('[document.querySelector("#kind")?.value,document.querySelector("#row-count")?.textContent,!!document.querySelector("#preview canvas")]');
        check(result[0]===kinds[i]&&result[1].startsWith(rows[i]+' rows')&&result[2],id+' opens in editor',JSON.stringify(result));
        await p.goto(pathToFileURL('dist/atlas.html').href);
        await p.waitFor('document.documentElement.dataset.ready');
      }
    }
    if(engine==='chrome'){
      await p.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await sleep(250);
      const still=await p.eval(`(async()=>{
        const sections=[...document.querySelectorAll('section')];
        const stamp=s=>s.querySelector('canvas').toDataURL();
        const frames=sections.map(stamp);
        sections.forEach(s=>s.querySelector('button').click());
        await new Promise(resolve=>setTimeout(resolve,240));
        return sections.every((s,i)=>s.querySelector('input').value==='1000'&&frames[i]===stamp(s));
      })()`);
      check(still,width+' reduced motion keeps all six final frames');
    }
    await p.close();
  }
}finally{await browser.close()}
done();
