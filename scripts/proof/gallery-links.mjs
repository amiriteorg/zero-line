import {pathToFileURL} from 'node:url';
import {checker} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';

const url=pathToFileURL('dist/gallery.html').href;
const {check,done}=checker('Gallery links and type');
const browser=await startBrowser();
try{
  for(const [width,height] of [[390,844],[1440,900]]){
    for(const id of ['heat','age','trains','power','births']){
      const p=await openPage(browser,{url:url+'#'+id,width,height});
      await p.waitFor('document.documentElement.dataset.ready');
      await sleep(220);
      const offsets=await p.eval(`(()=>{
        const s=document.getElementById('${id}');
        const edge=document.querySelector('nav').getBoundingClientRect().bottom;
        return [s,s.querySelector('.heading')].map(e=>Math.round(e.getBoundingClientRect().top-edge));
      })()`);
      check(Math.abs(offsets[0])<=1&&offsets[1]>=0&&offsets[1]<height/2,width+' #'+id+' clears the header',offsets.join(', '));
      await p.close();
    }
  }
}finally{await browser.close()}
done();
