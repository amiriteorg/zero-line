// Review recording of actual editor interactions. The dot reflects the
// pointer, which Chrome leaves out of headless screenshots.
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {save} from '../lib/node-io.mjs';

const folder=process.argv[2]||'out/editions-chrome';
mkdirSync(folder,{recursive:true});
const data=`Year,North,West,Central,East,South,Coast
2019,14,24,31,20,19,12
2020,18,26,29,25,20,13
2021,22,25,27,24,18,16
2022,26,24,25,27,19,20
2023,33,26,28,21,17,18
2024,36,29,25,24,19,22
2025,44,28,33,23,21,24`;
const title='North moved from fifth to first';
const b=await startBrowser();
const output=folder+'/editor.mp4';
const fps=12;
let frames=0;
try{
  const p=await openPage(b,{width:1280,height:800});
  const proc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','png','-i','-',
    '-vf','fps=30','-c:v','libx264','-preset','veryfast','-threads','3','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',output],
    {stdio:['pipe','ignore','inherit']});
  const exit=once(proc,'exit');
  let page=p;
  const shot=async()=>{
    const start=performance.now();
    const png=await page.screenshot();
    if(!proc.stdin.write(png)) await once(proc.stdin,'drain');
    frames++;
    await sleep(Math.max(0,1000/fps-(performance.now()-start)));
  };
  async function hold(count){
    for(let i=0;i<count;i++) await shot();
  }
  let x=40,y=750;
  async function move(selector){
    const r=await p.rect(selector);
    const toX=r.left+r.width/2,toY=r.top+r.height/2;
    const steps=Math.max(4,Math.min(10,Math.ceil(Math.hypot(x-toX,y-toY)/110)));
    for(let i=1;i<=steps;i++){
      const progress=.5-.5*Math.cos(Math.PI*i/steps);
      await p.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:x+(toX-x)*progress,y:y+(toY-y)*progress});
      await shot();
    }
    x=toX;
    y=toY;
  }
  async function click(selector){
    await move(selector);
    await p.click(selector);
  }
  try{
    await p.eval(`(()=>{
      const dot=document.createElement('span');
      Object.assign(dot.style,{position:'fixed',width:'14px',height:'14px',border:'2px solid white',boxShadow:'0 0 0 1px #222',borderRadius:'50%',pointerEvents:'none',background:'#2457ad',zIndex:30,top:'-50px'});
      document.body.append(dot);
      document.addEventListener('pointermove',e=>{dot.style.left=(e.clientX-7)+'px';dot.style.top=(e.clientY-7)+'px'});
    })()`);
    await hold(14);
    if(await p.text('#switch-paper')==='Night') await click('#switch-paper');
    await hold(8);
    await click('#paste-start');
    await hold(8);
    await p.send('Input.insertText',{text:data});
    await hold(11);
    await click('#use-clipboard');
    await hold(17);
    await click('[data-chart=bars]');
    await hold(10);
    for(const word of title.split(/(?<= )/)){
      await p.send('Input.insertText',{text:word});
      await hold(3);
    }
    await hold(5);
    await click('#edit-mark button');
    await hold(10);
    await click('[data-motion=play]');
    await hold(24);
    if(await p.eval('document.querySelector("[data-motion=play]").getAttribute("aria-label")==="Pause"')) await click('[data-motion=play]');
    await hold(10);
    const range=await p.rect('[data-motion=year]');
    await p.point([range.left+range.width-5,range.top+range.height/2]);
    await hold(11);
    await click('#quick-export');
    await hold(8);
    const choice='#exports [data-run=html]';
    await move(choice);
    const article=await p.download(choice);
    const url=pathToFileURL(save(folder+'/exported.html',article.bytes)).href;
    await hold(12);
    page=await openPage(b,{url,width:1280,height:800});
    await page.front();
    await page.waitFor('document.querySelector("figure[data-ready] canvas")');
    if(await page.eval('document.title')!==title||page.errors.length||p.errors.length||p.outside().length||page.outside().length) throw Error('Check the exported article');
    await hold(23);
  }finally{
    proc.stdin.end();
  }
  if((await exit)[0]!==0) throw Error('Video encoding failed');
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',output])).streams[0];
  if(Math.abs(info.duration-frames/fps)>.05||info.width!==1280||info.height!==800||info.r_frame_rate!=='30/1') throw Error('Unexpected format');
  console.log(output,info.nb_frames+' frames',info.duration+' seconds');
}finally{await b.close()}
