// Run story.mjs first to create the two editable projects in the editor.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {parsePDF} from '../lib/pdfparse.mjs';
import {size,tags} from './tools.mjs';
const {check,done}=checker('Reading marks in stories, single charts and still exports');
const b=await startBrowser();
const out=(name,data)=>save('out/reading-marks/'+name,data);
const open=async(p,name)=>{
  await p.setFiles('#project-file',[resolve('out/stories-chrome/'+name+'.json')]);
  await p.waitMessage('Project opened');
  await p.click('#story-start');
};
const metrics=async(p,w,h,dpr=1)=>{
  await p.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,mobile:false,deviceScaleFactor:dpr});
  await sleep(350);
};
async function read(p){
  const html=out('wind.html',(await p.download('#save-story')).bytes);
  const r=await openPage(b,{url:pathToFileURL(html).href,width:320,height:568});
  await r.send('Emulation.setTouchEmulationEnabled',{enabled:true});
  for(const n of [2,3]){
    const rect=await r.rect('.next');
    await r.touch([rect.left+rect.width/2,rect.top+rect.height/2]);
    await r.waitFor('document.querySelector(".story").dataset.step==="'+n+'"');
    await sleep(700);
    out('phone-'+n+'.png',await r.screenshot());
    check(await r.eval('!matchMedia("(hover:hover)").matches&&getComputedStyle(document.querySelector(".next")).backgroundColor===getComputedStyle(document.querySelector(".story")).color'),'tap releases the blue hover colour, step '+n);
  }
  const visible=await r.eval(`(()=>{
    const canvas=document.querySelector('.chapter:last-child canvas');
    const {width:w,height:h}=canvas;
    const px=canvas.getContext('2d').getImageData(0,0,w,h).data;
    let bottom=0;
    for(let i=0;i<px.length;i+=4) if(px[i+2]-px[i]>120) bottom=Math.floor(i/(4*w));
    const box=canvas.getBoundingClientRect();
    return [bottom,box.top+bottom*box.height/h,document.querySelector('.moves').getBoundingClientRect().top];
  })()`);
  check(visible[0]>100&&visible[1]<visible[2],'solar point and its number are visible at 320 × 568',visible.join(', '));
  await r.key('ArrowLeft');
  await sleep(900);
  for(const [w,h] of [[1280,800],[844,390],[390,844]]){
    await metrics(r,w,h);
    const x=await r.eval(`['.counter','.back','.chapter:nth-child(2) h2','.chapter:nth-child(2) .credit div'].map(s=>{
      const e=document.querySelector(s);
      return e.getBoundingClientRect().left+parseFloat(getComputedStyle(e).paddingLeft);
    })`);
    check(Math.max(...x)-Math.min(...x)<1,w+' common left edge for count, back arrow, headline and credit',x.join(', '));
    out('wind-'+w+'.png',await r.screenshot());
  }
  check(!r.errors.length&&!r.outside().length,'reader stays offline');
  await r.close();
  await p.front();
}

// Measure a patch well inside the tallest column, including the grid lines
// behind it. Sampling the background alone would give a false pass.
async function colour(p,label,rect,svg,scale,bytes){
  const type=label==='svg'?'svg+xml':'png';
  const src=bytes?'data:image/'+type+';base64,'+Buffer.from(bytes).toString('base64'):'';
  const result=await p.eval(`(async()=>{
    let canvas=document.querySelector('#preview canvas');
    const src=${JSON.stringify(src)};
    if(src){
      const image=new Image();
      image.src=src;
      await image.decode();
      canvas=document.createElement('canvas');
      canvas.width=image.width*${label==='pdf'?1:scale};
      canvas.height=image.height*${label==='pdf'?1:scale};
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    }
    const w=canvas.width,h=canvas.height;
    const ratio=Math.min(w/${svg.width},h/${svg.height});
    const dx=(w-ratio*${svg.width})/2,dy=(h-ratio*${svg.height})/2;
    const x=Math.ceil(dx+${+rect.x+.15*rect.width}*ratio),y=Math.ceil(dy+${+rect.y+.17*rect.height}*ratio);
    const a=Math.floor(${+rect.width}*ratio*.7),b=Math.floor(${+rect.height}*ratio*.65);
    const ctx=canvas.getContext('2d');
    const data=new Uint32Array(ctx.getImageData(x,y,a,b).data.buffer);
    return [new Set(data).size,data[0]!==new Uint32Array(ctx.getImageData(1,1,1,1).data.buffer)[0],a,b];
  })()`);
  check(result[0]===1&&result[1]&&result[2]>10&&result[3]>15,label+' at '+scale+'×, one colour inside the column',result.join(', '));
}
async function columns(p,step){
  await p.click('#story-done');
  await p.point([40,25]);
  await sleep(1600);
  for(const scale of [1,2,3]){
    await metrics(p,1210,800,scale);
    await metrics(p,1280,800,scale);
    check(await p.eval('document.querySelector("#preview canvas").width/document.querySelector("#preview canvas").clientWidth')===scale,'editor canvas really draws at '+scale+'×');
    const get=async id=>{
      await p.click('#quick-export');
      const data=(await p.download('[data-run='+id+']')).bytes;
      out(step+'-'+scale+'.'+id,data);
      return data;
    };
    const bytes=await get('svg');
    const markup=new TextDecoder().decode(bytes);
    const [svg]=tags(markup,'svg');
    const bar=tags(markup,'rect','column').sort((a,b)=>b.height-a.height)[0];
    await colour(p,'editor',bar,svg,scale);
    await colour(p,'svg',bar,svg,scale,bytes);
    await colour(p,'png',bar,svg,scale,await get('png'));
    const pdf=await get('pdf');
    const png=execFileSync('pdftoppm',['-singlefile','-png','-r',String(144*scale),'-'],{input:pdf,maxBuffer:16000000});
    await colour(p,'pdf',bar,svg,scale,png);
  }
}
try{
  const p=await openPage(b,{width:1280,height:800,panels:true});
  await open(p,'wind');
  await sleep(1500);
  out('editing.png',await p.screenshot());
  check(await p.eval('document.querySelector("#preview canvas").getBoundingClientRect().right<=document.querySelector("#story-editor").getBoundingClientRect().left'),'the Story panel leaves the full canvas in sight');
  await read(p);
  await p.choose('#step-list','2 · The year wind took the lead');
  await p.click('#story-done');
  await size(p,320,568);
  await sleep(1400);
  const get=async id=>{
    await p.click('#quick-export');
    return (await p.download('[data-run='+id+']')).bytes;
  };
  const svg=new TextDecoder().decode(await get('svg'));
  const dot=tags(svg,'circle').find(d=>+d.r===4.7);
  const label=tags(svg,'text','name').find(t=>t.text==='Wind');
  check(+label.x- +dot.cx<18&&+label.x>+dot.cx,'320 px still SVG places Wind beside the 2014 point');
  const bytes=await get('pdf');
  out('wind.pdf',bytes);
  const [pdf]=parsePDF(bytes);
  const wind=pdf.texts.find(t=>t.text==='Wind');
  const points=pdf.paths.filter(t=>t.points.length===48);
  const x=points[0].points.reduce((s,[x])=>s+x,0)/48;
  check(wind.x>x&&wind.x-x<18*pdf.height/tags(svg,'svg')[0].height,'PDF places Wind beside the 2014 point');
  await metrics(p,1280,800);
  await open(p,'twins');
  await p.choose('#step-list','2 · A sixteenfold gap');
  await columns(p,'vertical');
  await p.click('#story-start');
  await p.choose('#step-list','3 · Look at the other three quarters');
  await columns(p,'clusters');
  check(!p.errors.length&&!p.outside().length,'editor stays offline',p.errors.join(', '));
}finally{await b.close()}
done();
