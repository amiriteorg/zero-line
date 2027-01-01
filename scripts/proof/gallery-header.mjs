import {pathToFileURL} from 'node:url';
import {checker} from '../lib/node-io.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';

const url=pathToFileURL('dist/gallery.html').href;
const {check,done}=checker('Gallery header');
const browser=await startBrowser();
try{
  for(const [width,height] of [[390,844],[1440,900]]){
    const p=await openPage(browser,{url,width,height});
    await p.waitFor('document.documentElement.dataset.ready');
    for(const mode of ['paper','night']){
      if(await p.eval('document.documentElement.dataset.night')!==String(mode==='night')) await p.click('#theme');
      const results=await p.eval(`(async()=>{
        const nav=document.querySelector('nav');
        const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
        const light=s=>.05+s.match(/[\\d.]+/g).slice(0,3).reduce((sum,c,i)=>{
          const v=Number(c)/255;
          return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
        },0);
        const results=[];
        for(const section of document.querySelectorAll('section')){
          section.scrollIntoView();
          await next();
          await next();
          await next();
          const bg=getComputedStyle(nav).backgroundColor;
          const paper=getComputedStyle(section).backgroundColor;
          const ratios=[...nav.children].map(node=>{
            const ratio=light(getComputedStyle(node).color)/light(bg);
            return Math.max(ratio,1/ratio);
          });
          results.push([section.id,paper===bg,Math.min(...ratios)]);
        }
        return results;
      })()`);
      check(results.length===15,width+' '+mode+' all fifteen papers');
      for(const [id,matches,ratio] of results){
        check(matches&&ratio>=4.5,width+' '+mode+' '+id+' header matches with readable text',ratio.toFixed(2));
      }
    }
    check(!p.errors.length&&!p.outside().length,width+' offline with no errors',p.errors.join(', '));
    await p.close();
  }
}finally{await browser.close()}
done();
