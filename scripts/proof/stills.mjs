import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {parsePDF} from '../lib/pdfparse.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {tags} from './tools.mjs';

const b=await startBrowser();
const {check,done}=checker('Still exports');
const folder='out/stills-'+(process.env.ZERO_LINE_BROWSER||'chrome');
try{
  const p=await openPage(b,{width:1280,height:800});
  const get=async id=>{
    await p.click('#quick-export');
    const {bytes}=await p.download('#exports [data-run="'+id+'"]');
    save(folder+'/lines.'+id,bytes);
    return bytes;
  };
  await sleep(1450);
  await p.eval('document.querySelector("[data-motion=year]").focus()');
  await p.key('ArrowLeft');
  const box=await p.rect('#preview canvas');
  const button=await p.rect('[data-motion=play]');
  const y=button.top+button.height/2-box.top;
  const svg=new TextDecoder().decode(await get('svg'));
  const axes=tags(svg,'path','grid');
  const floor=Math.max(...axes.map(t=>+t.d.split(' ')[1].split('L')[0]));
  const year=tags(svg,'text','year')[0];
  const circles=tags(svg,'circle');
  check(year.text==='2024'&&circles.every(t=>+t.r<7),'SVG retains the year without play or slider circles');
  check(floor>y-30,'SVG plot extends into the former control row',floor+' vs '+y);
  const [pdf]=parsePDF(await get('pdf'));
  const scale=Math.min(pdf.width/box.width,pdf.height/box.height);
  const diameters=pdf.paths.filter(t=>t.points.length===48).map(t=>{
    const xs=t.points.map(q=>q[0]);
    return (Math.max(...xs)-Math.min(...xs))/scale;
  });
  check(pdf.texts.some(t=>t.text==='2024')&&diameters.length>=8&&diameters.every(d=>d<14),'PDF keeps the year and data dots without controls',diameters.length+' circles');
  const png=await get('png');
  const pixels=await p.eval(`(async()=>{
    const image=new Image();
    image.src='data:image/png;base64,${Buffer.from(png).toString('base64')}';
    await image.decode();
    const canvas=document.createElement('canvas');
    const w=canvas.width=image.width;
    const h=canvas.height=image.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    const scale=Math.min(w/${box.width},h/${box.height});
    const x=(w-scale*${box.width})/2;
    const y=(h-scale*${box.height})/2;
    function variation(left,top,width,height){
      const data=ctx.getImageData(x+left*scale,y+top*scale,width*scale,height*scale).data;
      const reds=data.filter((_,i)=>!(i%4));
      return Math.max(...reds)-Math.min(...reds);
    }
    // The first axis label may occupy the old button site. Compare the
    // entire control strip to the independently downloaded still drawing.
    const expected=new Image();
    expected.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(${JSON.stringify(svg)});
    await expected.decode();
    const strip=()=>ctx.getImageData(0,Math.floor(y+(${y}-20)*scale),w,Math.floor(40*scale)).data;
    const before=strip();
    const lettering=variation(${year.x-160},${year.y-29},158,58);
    ctx.drawImage(expected,x,y,${box.width}*scale,${box.height}*scale);
    const after=strip();
    const delta=before.reduce((max,v,i)=>Math.max(max,Math.abs(v-after[i])),0);
    return [delta,lettering];
  })()`);
  check(pixels[0]<5&&pixels[1]>80,'PNG matches the full SVG control strip and has visible year lettering',pixels.join(', '));
  const file=save(folder+'/page.html',await get('html'));
  const r=await openPage(b,{url:pathToFileURL(file).href,width:390,height:844});
  await r.front();
  await r.waitFor('document.querySelector("[data-motion=play]")');
  await r.click('[data-motion=play]');
  await sleep(250);
  const value=+await r.value('[data-motion=year]');
  check(value>0&&value<25,'the downloaded page still plays',value);
  check(!r.errors.length&&!p.errors.length&&!p.outside().length&&!r.outside().length,'no errors or external requests');
}finally{await b.close()}
done();
