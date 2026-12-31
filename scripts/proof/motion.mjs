import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {file,tags,size} from './tools.mjs';
import {quantities} from './motion-values.mjs';
import {stage} from './motion-stage.mjs';
import {examples} from './motion-examples.mjs';

const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const folder='out/motion-'+engine;
const {check,done}=checker('Motion in '+engine);
const b=await startBrowser();
const play='[data-motion=play]';
const range='[data-motion=year]';
const year='document.querySelector("[data-motion=year]")';
const names=['All countries','All countries','Denmark by source','Denmark by source','Europe’s electricity mix'];
const labels=['Climb','Zero','Stream','Lights','Flow'];

async function drawings(){
  const p=await stage(b,folder);
  for(const [w,h] of [[390,844],[1280,800]]){
    for(const night of [true,false]){
      for(const [i,name] of labels.entries()){
        const prefix=name+' '+w+(night?' Night':' Paper');
        const result=await p.eval(`Array.from({length:10},(_,k)=>{
          stage.show(${i},${w},${h},${night},k/9,k/4.5,1,k/9);
          return stage.inspect(stage.svg());
        })`);
        const issues=[...new Set(result.flatMap(r=>r.issues))];
        check(!issues.length&&result.every(r=>r.labels>=4),prefix+' canvas and SVG labels, bounds and dot spacing at ten moments',issues.join(', '));
        const minimum=Math.min(...result.map(r=>r.minimum));
        check(minimum>=4.5&&isFinite(minimum),prefix+' contrast',minimum.toFixed(2));
        for(const j of [0,12,25]){
          const svg=await p.eval(`(()=>{stage.show(${i},${w},${h},${night},${j}/25,0,1,${j}/25);return stage.svg()})()`);
          check(quantities(svg,i,j),prefix+' geometry agrees with CSV at '+(i===4?'particle phase '+j/25:2000+j));
        }
      }
    }
  }
  for(const [w,h] of [[390,844],[1440,860]]){
    await size(p,w,h);
    await p.eval('stage.timings('+w+','+h+')');
    await p.waitFor('window.stats!=null',30000);
    const {fps,mean,p95,max,slow}=await p.eval('window.stats');
    if(slow.length) console.log('Slow frames',JSON.stringify(slow));
    const detail=fps.toFixed(2)+' fps, mean '+mean.toFixed(2)+' ms, p95 '+p95.toFixed(2)+' ms, max '+max.toFixed(2)+' ms';
    check(w===390?max<8:Math.round(fps)>=60,w+' × '+h+' frame budget',detail);
  }
  await p.close();
}

async function editor(){
  const p=await openPage(b,{panels:true});
  for(const [i,name] of labels.entries()){
    await p.choose('#example',names[i]);
    await p.choose('#kind',name);
    await p.waitFor('document.querySelector("[data-motion=play]")');
    const svg=await file(p);
    save(folder+'/'+name+'.svg',svg);
    check((svg.match(/data:font\/woff2/g)||[]).length===2&&tags(svg,'text').length>=4&&
      svg.includes('class="'+['ridge','country','boundary','light','ribbon'][i]+'"')&&!svg.includes('<image'),name+' downloads marks, text and both fonts');
    const html=await file(p,'html');
    const bytes=Buffer.byteLength(html.replaceAll(/data:font\/woff2;base64,[a-zA-Z0-9+/=]+/g,'').replace(/<script type="application\/json">.*?<\/script>/s,''));
    check(bytes<=120000&&html.includes('Geist Mono')&&html.includes('Host Grotesk'),name+' portable article without fonts or JSON ≤120 kB',bytes+' bytes');
    const url=pathToFileURL(save(folder+'/'+name+'.html',html)).href;
    const r=await openPage(b,{url,width:390,height:844});
    await r.waitFor('document.querySelector("figure[data-ready] canvas")');
    await r.front();
    const rows=await r.eval('document.querySelectorAll("table tbody tr").length');
    check(rows===examples[i].table.rows.length&&await r.eval('document.querySelector("canvas").tabIndex===0'),name+' focusable canvas and alternative table',rows+' rows');
    await sleep(1100);
    if(i===1){
      const xy=[344,706];
      if(engine==='webkit'){
        // A real pointerdown bubbles from the touched canvas to the figure.
        await r.eval('document.querySelector("canvas").dispatchEvent(new PointerEvent("pointerdown",{pointerType:"touch",clientX:344,clientY:706,bubbles:true}))');
      }else{
        await r.send('Emulation.setTouchEmulationEnabled',{enabled:true});
        await r.touch(xy);
        await r.send('Emulation.setTouchEmulationEnabled',{enabled:false});
      }
      const hit=await r.text('[role=status]');
      check(hit.includes('Denmark')&&hit.includes('71'),'touch reads the Danish dot',hit);
    }
    await r.click('canvas');
    await r.key('ArrowDown');
    check(await r.eval('!!document.querySelector("[role=status]").textContent'),name+' keyboard selection reads a name and value');
    if(i!==4){
      await r.key('ArrowLeft');
      const old=+await r.value(range);
      await r.key('ArrowRight');
      check(+await r.value(range)===old+1,name+' keyboard advances one year');
      const rect=await r.rect(range);
      const at=t=>[rect.left+rect.width*t,rect.top+rect.height/2];
      await r.drag(at(.45),at(.23));
      await sleep(360);
      const picked=+await r.value(range);
      check(Number.isInteger(picked)&&picked>=4&&picked<=7,name+' drag to the first quarter',String(picked));
    }
    await r.click(play);
    await sleep(600);
    const playing=await r.eval('document.querySelector("[data-motion=play]").getAttribute("aria-label")==="Pause"');
    const interpolated=i===4||await r.eval(year+'.getAttribute("aria-valuetext").includes("interpolated")');
    await r.click(play);
    const paused=await r.eval('document.querySelector("[data-motion=play]").getAttribute("aria-label")==="Play"');
    await sleep(360);
    const settled=i===4||await r.eval('Number.isInteger(+'+year+'.value)&&!'+year+'.getAttribute("aria-valuetext").includes("interpolated")');
    check(settled&&playing&&paused&&interpolated&&html.includes('Values between observations are interpolated'),name+' play, labelled interpolation and pause');
    if(i===2){
      await r.click('[data-motion=mode1]');
      await sleep(700);
      check(await r.eval('document.querySelector("[data-motion=mode1]").getAttribute("aria-pressed")==="true"'),'Stream changes to share');
    }
    await size(r,1280,800);
    await r.waitFor('document.querySelector("canvas").clientWidth===1280');
    check(!r.outside().length&&!r.errors.length&&await r.eval('document.documentElement.scrollWidth===1280'),name+' responsive offline reader',r.errors.join(','));
    if(i===3&&engine==='chrome'){
      await r.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await r.goto(url);
      await r.waitFor('document.querySelector("canvas")&&document.fonts.status==="loaded"');
      await sleep(100);
      const capture='document.querySelector("canvas").toDataURL()';
      const first=await r.eval(capture);
      await sleep(1150);
      check(first===await r.eval(capture)&&+await r.value(range)===25,'reduced motion is still on the last year');
      await r.click('canvas');
      await r.key('ArrowLeft');
      check(first!==await r.eval(capture)&&+await r.value(range)===24,'reduced motion still responds to year keys');
    }
    await r.close();
    await p.front();
  }
  await p.choose('#example','All countries');
  await p.choose('#kind','Climb');
  await p.waitFor('document.querySelector("[data-motion=year]")');
  await p.eval('document.querySelector("canvas").focus()');
  await p.key('ArrowLeft');
  await p.key('ArrowDown');
  const firstName=await p.text('#preview [role=status]');
  await p.choose('#kind','Zero');
  await p.waitFor('document.querySelector("[data-motion=year]")');
  const changed=await file(p);
  const name=firstName.split(' ')[0];
  check(+await p.value(range)===24&&!!name&&tags(changed,'text').some(t=>t.text===name),'Climb to Zero keeps the selected country and year',firstName);
  await p.choose('#night','Paper');
  const paper=await file(p);
  check(tags(paper,'rect')[0].fill==='#fbf9f4','Paper selection changes saved background');
  const png=await p.download('#png');
  const image=new DataView(png.bytes.buffer,png.bytes.byteOffset);
  check(image.getUint32(16)===1200&&image.getUint32(20)===675,'PNG saved at selected size');
  await p.type('#paste-data','From,To,Year,Amount\nEast,Harbor,2020,10\nWest,Harbor,2020,90\nEast,Harbor,2021,38\nWest,Harbor,2021,62\nEast,Harbor,2022,56\nWest,Harbor,2022,44');
  await p.click('#import-data');
  await p.choose('#kind','Flow');
  for(const [j,expected] of [56,38,10].entries()){
    const output=await file(p);
    const nodes=tags(output,'rect','from');
    const share=+nodes[0].height/(+nodes[0].height+ +nodes[1].height);
    check(Math.abs(share*100-expected)<.001&&tags(output,'text','year')[0].text===String(2022-j),'annual Flow '+(2022-j)+' first node is '+expected+'%');
    await p.eval('document.querySelector("canvas").focus()');
    await p.key('ArrowLeft');
  }
  check(!p.outside().length&&!p.errors.length,'offline editor without errors',p.errors.join(','));
  await p.close();
}
try{
  await drawings();
  await editor();
}finally{
  await b.close();
}
done();
