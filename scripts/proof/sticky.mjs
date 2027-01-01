import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';

const {check,done}=checker('Gallery stories stay inside the viewport during actual input');
const b=await startBrowser();
try{
  for(const [width,height,touch] of [[1280,800,false],[390,844,true]]){
    const p=await openPage(b,{url:pathToFileURL('dist/gallery.html').href,width,height});
    await p.waitFor('document.querySelectorAll(".story.mounted").length===3');
    await p.eval('document.fonts.ready.then(()=>true)');
    if(touch) await p.send('Emulation.setTouchEmulationEnabled',{enabled:true});
    const ids=await p.eval('[...document.querySelectorAll(".story")].map(s=>s.id)');
    for(const id of ids){
      const section='document.getElementById("'+id+'")';
      await p.eval('scrollTo(0,'+section+'.offsetTop-document.querySelector("nav").offsetHeight)');
      await sleep(220);
      const sample=()=>p.eval(`(()=>{
        const section=${section}, box=section.querySelector('canvas').getBoundingClientRect();
        return [scrollY,box.top,box.bottom,+section.querySelector('input').value,document.querySelector('nav').offsetHeight];
      })()`);
      const points=[await sample()];
      const finger=(type,y)=>p.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{id:1,x:213,y}]:[]});
      const start=Math.round(points[0][2]-28);
      if(touch) await finger('touchStart',start);
      for(let i=1;i<=12;i++){
        if(touch) await finger('touchMove',start-48*i);
        else await p.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:832,y:420,deltaX:0,deltaY:44});
        await sleep(85);
        points.push(await sample());
        if(i===6||i===12) save('out/after/'+width+'-'+id+'-'+i+'.png',await p.screenshot());
      }
      if(touch) await finger('touchEnd');
      const [a,z]=[points[0],points.at(-1)];
      check(z[0]-a[0]>height*.6&&points.some(r=>r[3]>200&&r[3]<800)&&z[3]===1000,
        width+' '+id+' scroll crosses the whole story',points.map(r=>r[3]).join(','));
      check(points.every(r=>Math.abs(r[1]-a[1])<=1&&r[1]>=r[4]-1&&r[2]<=height+1),
        width+' '+id+' canvas stays in view',points.map(r=>Math.round(r[1])).join(','));
    }
    await p.close();
  }
}finally{await b.close()}
done();
