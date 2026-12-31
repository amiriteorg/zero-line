import {resolve} from 'node:path';
import {proof,width,file,near,tags,points} from './tools.mjs';
import {parsePDF} from '../lib/pdfparse.mjs';
import {openPage} from '../lib/person.mjs';
import * as chrome from '../lib/chrome.mjs';
import * as webkit from '../lib/webkit.mjs';
import * as firefox from '../lib/firefox.mjs';

async function raster(p,bytes,expected,w,h){
  return p.eval(`(async()=>{
    const image=new Image();
    image.src='data:image/png;base64,${Buffer.from(bytes).toString('base64')}';
    await image.decode();
    const canvas=document.createElement('canvas');
    const width=canvas.width=image.width;
    const height=canvas.height=image.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    const alpha=ctx.getImageData(0,0,1,1).data[3];
    const scale=Math.min(width/${w},height/${h});
    const dx=(width-scale*${w})/2,dy=(height-scale*${h})/2;
    const hits=${JSON.stringify(expected)}.filter(([x,y])=>{
      const px=dx+x*scale,py=dy+y*scale;
      for(let j=Math.floor(py)-1;j<=Math.floor(py)+1;j++){
        for(let i=Math.floor(px)-1;i<=Math.floor(px)+1;i++){
          if(Math.hypot(i+.5-px,j+.5-py)>1) continue;
          const [r,g,b,a]=ctx.getImageData(i,j,1,1).data;
          if(a>=60&&r<190&&g<190&&b<210) return true;
        }
      }
      return false;
    });
    return {width,height,alpha,count:hits.length};
  })()`);
}

await proof(10,'Images and print',async({p,b,check,out,gallery})=>{
  const title='Wind and solar · å ø ß ł';
  await p.type('#chart-title',title);
  const footnote='Shares are rounded to one decimal place.';
  await p.type('#footnote',footnote);
  await width(p,900);
  const svg=await file(p);
  out('lines.svg',svg);
  const screen=await p.eval(`[...document.querySelectorAll('#preview .series')].map(e=>[...e.points].map(v=>[v.x,v.y]))`);
  const marks=tags(svg,'polyline','series');
  const {width:w,height:h}=tags(svg,'svg')[0];
  const matches=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=1;
  check(marks.length===8&&tags(svg,'text').some(t=>t.text===title)&&marks.every((m,i)=>points(m).length===26&&points(m).every((pt,j)=>matches(pt,screen[i][j]))),'editable SVG text and 208 points match the preview within one pixel');
  for(const n of [1,2]){
    await p.choose('#resolution',n===1?'1200 × 675':'2400 × 1350');
    for(const transparent of [false,true]){
      if(await p.eval("document.querySelector('#transparent').checked")!==transparent) await p.click('#transparent');
      const {bytes}=await p.download('#png');
      out(n===1&&!transparent?'lines.png':'lines-'+n+'-'+transparent+'.png',bytes);
      const result=await raster(p,bytes,screen.flat(),w,h);
      check(result.width===n*1200&&result.height===n*675&&result.alpha===(transparent?0:255),result.width+' × '+result.height+' '+(transparent?'transparent':'opaque')+' PNG');
      check(result.count===208,'ink within one output pixel of all 208 projected points',String(result.count));
    }
  }
  const {bytes}=await p.download('#pdf');
  out('lines.pdf',bytes);
  const [page]=parsePDF(bytes);
  const paths=page.paths.filter(path=>path.points.length===26);
  check(near(page.width*25.4,180,.0001)&&near(page.height*25.4,100,.0001)&&!page.images.length,'180 × 100 mm PDF with no raster image');
  const scale=Math.min(page.width/w,page.height/h);
  const dx=(page.width-w*scale)/2,dy=(page.height-h*scale)/2;
  check(paths.length===8&&paths.every((path,i)=>path.points.every(([x,y],j)=>matches([(x-dx)/scale,(y-dy)/scale],screen[i][j]))),'all eight 26-point PDF paths match the preview within a pixel');
  const pdf=new TextDecoder().decode(bytes);
  const chars=new Map([...pdf.matchAll(/^<([\da-f]{2})> <([\da-f]{4})>$/gm)].map(m=>[parseInt(m[1],16),String.fromCharCode(parseInt(m[2],16))]));
  const words=page.texts.map(t=>[...t.text].map(c=>chars.get(c.charCodeAt(0))).join(''));
  check(words.includes(title)&&words.includes('Source: Ember, CC BY 4.0')&&pdf.includes('/ToUnicode'),'selectable PDF title and source, including å ø ß ł');
  const note=tags(svg,'text','footnote')[0];
  const credit=tags(svg,'text').find(t=>t.text.startsWith('Source:'));
  check(note?.text===footnote&&+note.y<+credit.y&&words.includes(footnote)&&(await file(p,'html')).includes(footnote),'separate footnote precedes the source and survives SVG, PDF and HTML export');
  await gallery('pictures');
  await p.type('[data-cell="1:1"]','11.7');
  await p.click('#switch-paper');
  await p.click('#draft');
  const saved=await file(p,'save-project');
  const path=resolve(out('project.json',saved));
  const drawing=await file(p);
  async function reopen(page){
    await page.setFiles('#project-file',[path]);
    await page.waitMessage('Project opened');
    return await file(page,'save-project')===saved&&await file(page)===drawing;
  }
  await p.choose('#example','A decade of change');
  check(await reopen(p),'project reopens with data, correction history, lettering, size and theme intact');
  const malformed=JSON.parse(saved);
  malformed.table.rowNumbers[0]='invalid';
  const invalid=out('invalid.json',JSON.stringify(malformed));
  await p.setFiles('#project-file',[resolve(invalid)]);
  await p.waitMessage('Could not open');
  check((await p.text('#message')).includes('Could not open')&&await file(p,'save-project')===saved,'invalid project metadata cannot replace the open chart');
  const other=process.env.ZERO_LINE_BROWSER&&process.env.ZERO_LINE_BROWSER!=='chrome'?chrome:webkit.findWebkit()?webkit:firefox;
  if(other.findFirefox&&!other.findFirefox()) throw Error('A second browser is needed for the project round trip.');
  const browser=await other.launch();
  try{
    browser.downloads=b.downloads;
    await browser.send('Browser.setDownloadBehavior',{behavior:'allowAndName',downloadPath:b.downloads,eventsEnabled:true});
    const second=await openPage(browser,{panels:true,printWidth:600});
    check(await reopen(second)&&!second.errors.length&&!second.outside().length,'second browser reproduces the saved project and drawing',browser.name);
  }finally{await browser.close()}
});
