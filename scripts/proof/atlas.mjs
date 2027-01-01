import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {tags,file} from './tools.mjs';

const {check,done}=checker('Offline globe and local map');
const browser=await startBrowser();
const chrome=(process.env.ZERO_LINE_BROWSER||'chrome')==='chrome';
const folder='out/seven/';
const routes='From,To,Passengers\nCopenhagen,Tokyo,15\nTokyo,Copenhagen,6\nCopenhagen,Cairo,3\nTokyo,Singapore,9\nLondon,Singapore,12';
const cities='Town,Change\nCopenhagen,38\nAarhus,-18\nOdense,11\nHamburg,-16\nBerlin,33\nOslo,25\nStockholm,12';
try{
  const p=await openPage(browser,{width:1280,height:800,panels:true});
  async function paste(csv,kind,title){
    await p.click('#start-again');
    await p.type('#paste-data',csv);
    await p.click('#import-data');
    await p.choose('#kind',kind);
    await p.type('#chart-title',title);
    await sleep(1600);
  }
  async function upload(id,name,text){
    await p.eval(`(()=>{
      const e=document.querySelector('${id}');
      const d=new DataTransfer();
      d.items.add(new File([${JSON.stringify(text)}],'${name}'));
      e.files=d.files;
      e.dispatchEvent(new Event('change'));
    })()`);
    await sleep(500);
  }
  async function publish(id){
    const path=save(folder+id+'.html',await file(p,'html'));
    for(const width of [1280,1440,390]){
      const q=await openPage(browser,{url:pathToFileURL(path).href,width,height:width===390?844:width===1440?900:800});
      await q.waitFor('document.querySelector("canvas")');
      await sleep(1280);
      if(chrome) save(folder+id+width+'.png',await q.screenshot());
      if(id==='globe'){
        const snapshot=()=>q.eval('document.querySelector("canvas").toDataURL().slice(35000,50000)');
        const initial=await snapshot();
        const mid=[width/2,360];
        if(width===390&&browser.fingers) await q.touch(mid,[mid[0]+30,360],[mid[0]+70,360]);
        else await q.drag(mid,[mid[0]+75,360]);
        await sleep(250);
        check(initial!==await snapshot(),width+' turning by pointer');
        await q.eval('document.querySelector("canvas").focus()');
        await q.key('Home');
        await sleep(200);
        const before=await q.eval('document.querySelector("canvas").toDataURL().slice(35000,50000)');
        await q.eval('document.querySelector("canvas").focus()');
        await q.key('ArrowRight');
        const after=await q.eval('document.querySelector("canvas").toDataURL().slice(35000,50000)');
        check(before!==after,width+' keyboard changes the image');
        if(chrome&&width!==1440){
          if(width===390) await q.send('Emulation.setCPUThrottlingRate',{rate:4});
          const fps=await q.eval(`new Promise(resolve=>{
            const c=document.querySelector('canvas'),ctx=c.getContext('2d');
            let frames=0;
            const clear=ctx.fillRect.bind(ctx);
            ctx.fillRect=(...args)=>{frames++;clear(...args)};
            let n=0,start;
            const fire=type=>c.dispatchEvent(new PointerEvent(type,{pointerId:1,clientX:100+n,clientY:280}));
            function next(t){
              if(!n) fire('pointerdown');
              if(n===6){start=t;frames=0}
              if(n++===66){
                fire('pointerup');
                resolve(frames*1000/(t-start));
              }else{
                fire('pointermove');
                requestAnimationFrame(next);
              }
            }
            requestAnimationFrame(next);
          })`);
          if(width===390) await q.send('Emulation.setCPUThrottlingRate',{rate:1});
          check(Math.round(fps)>=(width===390?30:60),width+' frames per second'+(width===390?' at 4× slowdown':''),fps.toFixed(2));
        }
      }
      check(!q.errors.length&&!q.outside().length,width+' offline '+id,q.errors.join(','));
      await q.close();
    }
    await p.front();
  }
  await paste(routes,'Globe','Routes between Europe and East Asia');
  await p.type('#centre','60, 42');
  await p.eval("document.querySelector('#sunDate').value='2026-06-21T12:00', document.querySelector('#sunDate').dispatchEvent(new Event('change'))");
  await p.choose('#night','Night');
  const svg=await file(p);
  for(const key of ['night','land','lake','graticule']) check(tags(svg,'path',key).length>0,'SVG contains '+key);
  check(tags(svg,'path','arrowhead').length===5,'five directed routes');
  await publish('globe');
  await p.choose('#night','Paper');
  await publish('day');
  await paste(cities,'Map of a place','Changes around the Baltic');
  await p.choose('#night','Paper');
  await p.choose('#zoom','12×');
  await p.type('#radiusKm','220');
  await publish('local');
  await p.choose('#night','Night');
  await publish('dusk');
  const local=await file(p);
  check(tags(local,'circle','marker').length===7&&new Set(tags(local,'circle','marker').map(t=>t.fill)).size===2,'signed symbols');
  check(tags(local,'rect','locator').length&&tags(local,'path','scale').length&&tags(local,'path','radius').length,'inset, distance and radius');
  await upload('#geo','test.geojson',JSON.stringify({features:[{properties:{name:'Zone'},geometry:{type:'Polygon',coordinates:[[[10,55],[14,55],[14,57],[10,55]]]}}]}));
  check(tags(await file(p),'path','area').length===1,'imported polygon');
  await upload('#data-file','walk.gpx','<gpx><trk><trkseg>'+[1,2,3].map(i=>'<trkpt lat="55" lon="'+i+'"><ele>'+i+'</ele><time>2026-01-01T10:0'+i+':00Z</time></trkpt>').join('')+'</trkseg></trk></gpx>');
  const data=JSON.parse(await file(p,'save-project'));
  check(data.table.rows[2]?.[1]===120&&tags(await file(p),'path','track').length===2,'GPX positions and elapsed time');
  check(!p.errors.length&&!p.outside().length,'clean editor',p.errors.join(', '));
}finally{await browser.close()}
done();
