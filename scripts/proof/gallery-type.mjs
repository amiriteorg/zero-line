import {pathToFileURL} from 'node:url';
import {checker} from '../lib/node-io.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';

const url=pathToFileURL('dist/gallery.html').href;
const {check,done}=checker('Gallery type and colours');
const browser=await startBrowser();
try{
  for(const [width,height] of [[320,800],[390,844],[1440,900]]){
    const p=await openPage(browser,{url,width,height});
    await p.waitFor('document.documentElement.dataset.ready');
    const faces=await p.eval(`[...document.querySelectorAll('section[data-names]')].map(section=>{
      const css=[...section.querySelectorAll('.stage *')].filter(e=>e.offsetWidth&&e.textContent.trim());
      const sizes=css.map(e=>parseFloat(getComputedStyle(e).fontSize));
      const ctx=section.querySelector('canvas').getContext('2d');
      const text=ctx.fillText;
      const painted=[];
      ctx.fillText=function(...args){
        painted.push(Number(this.font.match(/([\\d.]+)px/)[1]));
        return text.apply(this,args);
      };
      const slider=section.querySelector('input');
      for(const value of [0,500,1000]){
        slider.value=value;
        slider.dispatchEvent(new Event('input'));
      }
      ctx.fillText=text;
      const print=[...section.querySelectorAll('.static svg text')].map(t=>parseFloat(t.getAttribute('font-size')));
      return [section.id,Math.min(...sizes),Math.min(...painted),Math.min(...print)];
    })`);
    check(faces.length===9,width+' all nine older sections');
    for(const [id,...sizes] of faces){
      check(sizes.every(n=>Number.isFinite(n)&&n>=12),width+' '+id+' minimum CSS, canvas and SVG sizes',sizes.join(', '));
    }
    await p.close();
  }
}finally{await browser.close()}
done();
