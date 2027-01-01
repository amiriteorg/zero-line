import {startBrowser, openPage} from '../lib/person.mjs';
import {pathToFileURL} from 'node:url';
import {checker} from '../lib/node-io.mjs';
const {check,done}=checker('Turning all storm tracks in Chrome');
const b=await startBrowser();
try{
 for(const width of [1280,390]){
   const q=await openPage(b,{url:pathToFileURL('dist/gallery.html').href,width,height:width===390?844:800});
   await q.waitFor('document.documentElement.dataset.ready');
   await q.eval("const bar=document.querySelector('#storms input');bar.value=1000;bar.dispatchEvent(new Event('input'))");
   if(width===390) await q.send('Emulation.setCPUThrottlingRate',{rate:4});
   const fps=await q.eval(`new Promise(resolve=>{
     const c=document.querySelector('canvas'),ctx=c.getContext('2d');
     let n=0,start,count=0;
     const old=ctx.fillRect.bind(ctx);
     ctx.fillRect=(...args)=>{if(args[0]===0&&args[1]===0) count++;old(...args)};
     const fire=type=>c.dispatchEvent(new PointerEvent(type,{pointerId:1,clientX:100+n,clientY:280}));
     function step(t){
       if(n===0) fire('pointerdown');
       if(n===6){start=t;count=0}
       if(n++===66){
         fire('pointerup');
         resolve([count*1000/(t-start),count]);
       }else{
         fire('pointermove');
         requestAnimationFrame(step);
       }
     }
     requestAnimationFrame(step);
   })`);
   if(width===390) await q.send('Emulation.setCPUThrottlingRate',{rate:1});
   check(fps[1]===60&&Math.round(fps[0])>=(width===390?30:60),width+' storm frames per second'+(width===390?' at 4× slowdown':''),fps[0].toFixed(2));
   check(!q.errors.length&&!q.outside().length,width+' offline',q.errors.join());
   await q.close();
 }
}finally{await b.close()}
done();
