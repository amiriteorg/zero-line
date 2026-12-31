// Run story.mjs first. Apart from simulating missing codecs, all controls
// are operated on the finished editor. FFmpeg only reads the downloaded files.
import {resolve} from 'node:path';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';
import {inspect} from './film-inspect.mjs';

const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const folder='out/film-'+engine+'/';
const {check,done}=checker('Offline film · '+engine);
const b=await startBrowser();
const table='Year,North,South\n2020,20,10\n2021,40,10\n2022,60,10';
const words=['North tripled in two years','South held steady at ten.','Example counts'];
async function open(p){
  await p.click('#quick-export');
  await p.click('[data-run=save-film]');
  await ready(p);
}
async function ready(p){
  await p.waitFor('!document.querySelector("#film-status").textContent.startsWith("Checking")');
}
async function record(p,title,w,h,story=false){
  const base=folder+title;
  const count=story?1110:300;
  await p.choose('#film-size',w+' × '+h);
  await ready(p);
  console.log(title,await p.text('#film-status'));
  save(base+'-editor.png',await p.screenshot());
  for(const [name,n] of [['first',0],['middle',story?555:120],['last',count-1]]){
    if(name==='middle'){
      const box=await p.rect('#film-frame');
      await p.point([box.left+box.width*n/count,box.top+box.height/2]);
    }
    // WebKit returns focus to the dialog after clicking the track.
    await p.eval('document.querySelector("#film-frame").focus()');
    if(name==='last') await p.key('End');
    let position=+await p.value('#film-frame');
    if(Math.abs(position-n)>10) throw Error('Slider stopped at '+position+' instead of '+n);
    while(position!==n){
      await p.key(position<n?'ArrowRight':'ArrowLeft');
      const next=+await p.value('#film-frame');
      if(next===position) throw Error('Slider did not move.');
      position=next;
    }
    save(base+'-'+name+'.png',(await p.download('#film-png')).bytes);
    save(base+'-'+name+'.svg',(await p.download('#film-svg')).bytes);
    if(name==='middle') save(base+'-middle.pdf',(await p.download('#film-pdf')).bytes);
  }
  await p.click('#film-make');
  await p.waitFor('!document.querySelector("#film-make").disabled',240000);
  if(await p.eval('document.querySelector("#film-file").hidden')) throw Error(await p.text('#film-status'));
  const {name,bytes}=await p.download('#film-file');
  const ext=name.split('.').at(-1);
  const movie=save(base+'.'+ext,bytes);
  check(ext===(title==='fallback'?'webm':'mp4'),title+' codec choice',ext);
  inspect({check,base,movie,w,h,count,table,words,story});
}
try{
  const p=await openPage(b,{width:1280,height:800,panels:true});
  await p.type('#paste-data',table);
  await p.click('#import-data');
  await p.choose('#kind','Bars');
  await p.type('#source',words[2]);
  await p.click('#story-start');
  await p.type('#step-title',words[0]);
  await p.type('#step-sentence',words[1]);
  await p.click('#story-done');
  await open(p);
  if(engine==='chrome'){
    await p.click('#film-make');
    await p.click('#film-close');
    await p.waitFor('!document.querySelector("#film").open');
    await open(p);
    check(await p.eval('document.querySelector("#film-file").hidden&&!document.querySelector("#film-make").disabled'),'cancel discards a partial film and allows a new export');
  }
  await record(p,'chart',1920,1080);
  if(engine==='chrome'){
    await record(p,'square',1080,1080);
    await record(p,'chart-tall',1080,1920);
    await record(p,'chart-portrait',1080,1350);
  }
  await p.click('#film-close');
  await p.setFiles('#project-file',[resolve('out/stories-'+engine+'/wind.json')]);
  await p.waitMessage('Project opened');
  await open(p);
  await record(p,'story',1080,1920,true);
  if(engine==='chrome'){
    await record(p,'portrait',1080,1350,true);
    await record(p,'story-square',1080,1080,true);
    await record(p,'story-wide',1920,1080,true);
  }
  await p.click('#film-close');
  if(engine==='chrome'){
    await p.click('#undo');
    await p.eval(`{const test=VideoEncoder.isConfigSupported.bind(VideoEncoder);
      VideoEncoder.isConfigSupported=cfg=>cfg.codec.startsWith("avc")?Promise.resolve({supported:false}):test(cfg)}`);
    await open(p);
    await record(p,'fallback',1080,1080);
    await p.click('#film-close');
  }
  check(!p.errors.length&&!p.outside().length,'editor stays offline',p.errors.join(', '));
  const mobile=await openPage(b,{width:390,height:844});
  await mobile.eval('window.VideoEncoder=undefined');
  await open(mobile);
  save(folder+'pictures.png',await mobile.screenshot());
  check((await mobile.text('#film-status')).includes('save a picture')&&await mobile.eval('document.querySelector("#film-make").hidden'),'unsupported browser explains the picture option');
  check((await mobile.download('#film-png')).bytes.length>10000,'picture is downloadable without an encoder');
  check(!mobile.errors.length&&!mobile.outside().length,'no errors or external requests',mobile.errors.join(', '));
}finally{await b.close()}
done();
