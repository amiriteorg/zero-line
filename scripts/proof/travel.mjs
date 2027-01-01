import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {openPage,startBrowser,sleep} from '../lib/person.mjs';
import {writeSteps} from './write-story.mjs';
import {csv,tags} from './tools.mjs';

const root='out/sixth/';
const {check,done}=checker('Following a country from dot to bar to map');
const browser=await startBrowser();
const data=csv('carbon');
const lookup=country=>data.find(r=>r[0]===country);
const rows=data.slice().reverse().map(r=>[r[0],r[2]].join(','));
const carbon=['Country,CO2 per kWh in grams',...rows].join('\n');
const subtitle='Electricity in 40 European countries · 2025';
const source='Ember · Yearly Electricity Data · CC BY 4.0';
const steps=[
  {kind:'Scatter plot',title:'Similar shares, different emissions',sentence:'Poland and Sweden both got a quarter of their power from wind and sun.',
    data:readFileSync('examples/carbon.csv','utf8').trim()},
  {kind:'Bars',title:'Poland emitted 16 times as much',sentence:'Each kilowatt-hour cost 591 grams of CO₂ in Poland and 36 in Sweden.',data:carbon},
  {kind:'Map',title:'Sweden sits near the low end',sentence:'Only three countries in this group emitted less per kilowatt-hour.',data:carbon}
].map((s,i)=>({...s,subtitle:i?'Grams of CO₂ per kilowatt-hour · 2025':subtitle,description:s.sentence,highlight:'Sweden'}));

async function openStory(p,name,steps,credit){
  await p.click('#start-again');
  await writeSteps(p,{night:true,steps},credit);
  await p.click('#story-start');
  const html=save(root+name+'.html',(await p.download('#save-story')).bytes);
  await p.click('#story-done');
  return pathToFileURL(html).href;
}

async function speed(){
  const editor=await openPage(browser,{width:1280,height:800,panels:true});
  const rows=Array.from({length:200},(_,i)=>'Area '+i+','+(i+1)+','+(i%17+1));
  const table=['Area,X,Y',...rows].join('\n');
  const pair=['Scatter plot','Bars'].map(kind=>({kind,title:kind,sentence:'Two hundred areas.',description:kind,data:table,subtitle:'Test'}));
  const url=await openStory(editor,'two-hundred',pair,'Generated test');
  const p=await openPage(browser,{url,width:390,height:844});
  await p.waitFor('document.querySelector(".story").dataset.ready==="true"');
  check(await p.eval('document.querySelectorAll(".chapter").length===2'),'only the two stress-test steps are present');
  await p.send('Emulation.setCPUThrottlingRate',{rate:4});
  const sample=await p.eval(`new Promise(resolve=>{
    const pages=document.querySelector('.pages');
    pages.style.scrollSnapType='none';
    const ticks=[],draws=[];
    const proto=CanvasRenderingContext2D.prototype;
    const {arc,beginPath,lineTo,fill}=proto;
    let count=0,edges=0;
    // A circular head uses arc. A square rounding into a dot uses
    // nineteen segments plus the closing edge of the filled path.
    proto.beginPath=function(){edges=0;return beginPath.call(this)};
    proto.lineTo=function(x,y){edges++;return lineTo.call(this,x,y)};
    proto.fill=function(...args){if(edges===19) count++;return fill.apply(this,args)};
    proto.arc=function(...args){count++;return arc.apply(this,args)};
    function step(now){
      ticks.push(now);
      draws.push(count);
      count=0;
      pages.scrollTop=pages.clientHeight*(.06+.88*(ticks.length%60)/60);
      if(ticks.length<131) requestAnimationFrame(step);
      else resolve([120000/(ticks.at(-1)-ticks[10]),draws.slice(11).filter(n=>n===200).length]);
    }
    requestAnimationFrame(step);
  })`);
  await p.send('Emulation.setCPUThrottlingRate',{rate:1});
  check(sample[0]>=59.5&&sample[1]===120,'200 marks at 390 px and 4× CPU slowdown, 60 fps',sample.join(' fps, frames with all dots '));
}
try{
  const p=await openPage(browser,{width:1280,height:800,panels:true});
  check(data.length===40&&+lookup('Poland')[2]/+lookup('Sweden')[2]>16&&
    data.filter(r=>+r[2]<36).length===3,'headline figures and country count');
  const url=await openStory(p,'travel',steps,source);
  save(root+'travel.json',(await p.download('#save-project')).bytes);
  await p.click('#quick-export');
  await p.click('[data-run=save-film]');
  await p.choose('#film-size','1080 × 1920');
  await p.waitFor('!document.querySelector("#film-make").hidden');
  const seconds=s=>Math.ceil((s.title+' '+s.sentence).split(/\s+/).length/3);
  const mid=30*seconds(steps[0])+15;
  const total=30*(steps.reduce((n,s)=>n+seconds(s),0)+2);
  const r=await p.rect('#film-frame');
  await p.point([r.left+r.width*mid/total,r.top+r.height/2]);
  await p.eval('document.querySelector("#film-frame").focus()');
  for(let n=0;n<28&&+await p.value('#film-frame')!==mid;n++){
    await p.key(+await p.value('#film-frame')<mid?'ArrowRight':'ArrowLeft');
  }
  check(+await p.value('#film-frame')===mid,'middle of first passage',mid);
  const svg=new TextDecoder().decode((await p.download('#film-svg')).bytes);
  save(root+'travel-mid.svg',svg);
  check(tags(svg,'circle','flight').length===40&&!tags(svg,'text').length,'forty travelling dots with no incorrect labels');
  await p.click('#film-make');
  await p.waitFor('!document.querySelector("#film-make").disabled',240000);
  const movie=save(root+'travel.mp4',(await p.download('#film-file')).bytes);
  const metadata=execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',movie]);
  const [video]=JSON.parse(metadata).streams;
  check(+video.nb_read_frames===total&&video.avg_frame_rate==='30/1','decoded silent story',video.nb_read_frames+' frames');
  execFileSync('ffmpeg',['-v','error','-threads','2','-y','-i',movie,'-filter_threads','1','-vf','fps=10,scale=96:-2,tile=10x'+total/30+':padding=2:color=gray','-frames:v','1',root+'travel.png']);
  const story=await openPage(browser,{url,width:390,height:844});
  await story.waitFor('document.querySelector(".story").dataset.ready==="true"');
  const pictures=new Map();
  for(const stop of [0,.5,1,1.5,2,1.5,1,.5,0]){
    await story.eval('document.querySelector(".pages").scrollTop=document.querySelector(".pages").clientHeight*'+stop);
    await sleep(420);
    const image=await story.screenshot();
    if(pictures.has(stop)) check(image.equals(pictures.get(stop)),'same pixels on return to '+stop);
    else{
      save(root+'step-'+stop+'.png',image);
      pictures.set(stop,image);
      const ratio=await story.eval('document.querySelector(".pages").scrollTop/document.querySelector(".pages").clientHeight');
      check(Math.abs(stop-ratio)<.005,'held at '+stop,ratio);
    }
  }
  check(!p.errors.length&&!story.errors.length&&!p.outside().length&&!story.outside().length,'offline and error free');
  await speed();
}finally{await browser.close()}
done();
