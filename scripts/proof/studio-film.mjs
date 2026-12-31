// Review recording of actual editor interactions. The dot reflects the
// pointer, which Chrome leaves out of headless screenshots.
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {tags,screenY} from './tools.mjs';
import {parsePDF} from '../lib/pdfparse.mjs';
import {save} from '../lib/node-io.mjs';

const folder=process.argv[2]||'out/editions-chrome';
mkdirSync(folder,{recursive:true});
const title='Bicycle sales doubled in six years';
const data=title+`\nYear,City bikes,Cargo bikes
2019,120,21
2020,144,
2021,139,46
2022,195,53
2023,206,
2024,228,76
2025,240,92
Source: Cycle survey`;
const note='New cycle route';
const b=await startBrowser();
const output=folder+'/editor.mp4';
const fps=12;
let frames=0;
try{
  const p=await openPage(b,{width:1280,height:800});
  // Use a rehearsal to read point coordinates from the actual download.
  // This keeps measuring clicks and their download notices out of the film.
  await p.click('#paste-start');
  await p.type('#clipboard',data);
  await p.click('#use-clipboard');
  await p.click('[data-chart=lines]');
  await sleep(1450);
  await p.click('#quick-export');
  const svg=new TextDecoder().decode((await p.download('#exports [data-run=svg]')).bytes);
  await p.click('#start-again');
  await p.goto(await p.eval('location.href'));
  await p.waitFor("document.querySelector('#preview canvas')");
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
    const r=typeof selector==='string'?await p.rect(selector):selector;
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
    await click('[data-chart=lines]');
    await hold(18);
    const plot=await p.rect('#preview canvas');
    const liveY=await screenY(p,svg);
    const target=(x,y)=>({left:plot.left+Number(x),top:plot.top+liveY(Number(y)),width:0,height:0});
    const line=tags(svg,'path','series').find(t=>t['data-record']==='[0]');
    const path=line.d.match(/-?[\d.]+/g).map(Number);
    await move(target(path[6],path[7]));
    await p.point([x,y]);
    await hold(6);
    await click('text=Add a note');
    for(const word of note.split(/(?<= )/)){
      await p.send('Input.insertText',{text:word});
      await hold(4);
    }
    await click('text=Save note');
    await hold(14);
    const ticks=tags(svg,'text','tick');
    const a=ticks.find(t=>t.text==='2021'),z=ticks.find(t=>t.text==='2024');
    await move(target(a.x,a.y));
    await p.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
    await move(target(z.x,z.y));
    await p.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
    await hold(15);
    await click('#quick-export');
    await hold(9);
    const pdfButton='#exports [data-run=pdf]';
    await move(pdfButton);
    const pdf=await p.download(pdfButton);
    const [pagePDF]=parsePDF(pdf.bytes);
    if(!pagePDF.texts.some(t=>t.text.includes(note))||!pagePDF.paths.some(path=>path.points.length===7)) throw Error('Missing PDF marks');
    save(folder+'/exported.pdf',pdf.bytes);
    await hold(12);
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
    const settings=await page.eval('JSON.parse(document.querySelector("script[type=\\"application/json\\"]").textContent).options');
    if(settings.note!==note||settings.anchor!==3||settings.band?.join()!=='2,5') throw Error('Check the exported note and range');
    await hold(23);
  }finally{
    proc.stdin.end();
  }
  if((await exit)[0]!==0) throw Error('Video encoding failed');
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',output])).streams[0];
  if(Math.abs(info.duration-frames/fps)>.05||info.width!==1280||info.height!==800||info.r_frame_rate!=='30/1') throw Error('Unexpected format');
  console.log(output,info.nb_frames+' frames',info.duration+' seconds');
}finally{await b.close()}
