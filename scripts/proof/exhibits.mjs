import {readFileSync,statSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {checker,save} from '../lib/node-io.mjs';

const {check,done}=checker('Opening six of fifteen exhibits');
const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const folder='out/seven/'+engine+'/';
const browser=await startBrowser();
const ids=['storms','income','ice','seats','imports','co2'];
const kinds=['globe','scatter','cycle','seats','locator','lines'];
const rows=[4103,11343,366,9,7,825];
const words=[['Equator','Haiyan 2013','4,103 storms'],['Oman','2024','1960–64 · 37.47','2020–24 · 78.38','$2,612','$18,005'],
  ['2012','3.34','2026'],['717','Majority 359','396 of 717','The Left','Greens/EFA','S&D','Renew','EPP','ECR','PfE','ESN','NI'],
  ['France','Switzerland','Italy','21.90 TWh','21.71 TWh','4.90 TWh','3.24 TWh','2.53 TWh','1.62 TWh','<0.01 TWh'],['2025 · 427.35 ppm','1958','2026']];
try{
  const size=name=>statSync('dist/'+name+'.html').size;
  check(size('index')<2500000&&size('gallery')<2000000,'editor and combined gallery budgets',[size('index'),size('gallery')].join(', '));
  for(const [width,height] of [[390,844],[1280,800],[1440,900]]){
    const p=await openPage(browser,{url:pathToFileURL('dist/gallery.html').href,width,height});
    await p.waitFor('document.documentElement.dataset.ready');
    check(await p.eval('document.querySelectorAll("section.mounted").length===15&&document.querySelector("section").id==="storms"'),width+' opens with storms and all fifteen pages');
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
        await p.front();
        await p.click('#quick-export');
        await p.waitFor('document.querySelector("#exports [data-run=save-project]")?.offsetWidth');
        const editor=JSON.parse(new TextDecoder().decode((await p.download('#exports [data-run="save-project"]')).bytes));
        const source=readFileSync('examples/seven/'+(id==='imports'?'power':id)+'.csv','utf8');
        check(editor.original===source,id+' complete table survives packing and editor link');
        check(result[0]===kinds[i]&&result[1].startsWith(rows[i]+' rows')&&result[2],id+' opens in editor',JSON.stringify(result));
        await p.goto(pathToFileURL('dist/gallery.html').href);
        await p.waitFor('document.documentElement.dataset.ready');
      }
    }
    if(engine==='chrome'){
      await p.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await sleep(250);
      const still=await p.eval(`(async()=>{
        const sections=[...document.querySelectorAll('section.atlas')];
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
