import {sample,kinds,districts} from './cases.js';
import {readProject} from '../../src/project.js';
import {publication} from '../../src/publish.js';
import {draw} from '../../src/draw.js';
import {readerTable} from '../../src/table.js';
import {png,pdf} from '../../src/pictures.js';
import {parsePDF} from '../lib/pdfparse.mjs';
import {measurements} from './values.js';

const parser=new DOMParser();
document.head.innerHTML='<style>'+READER_CSS+'</style>';
const frame=document.createElement('main');
document.body.append(frame);

function layout(root,width){
  if(root.classList.contains('reader')){
    for(const cell of root.querySelectorAll('th,td')){
      if(cell.scrollWidth>cell.clientWidth+1||cell.scrollHeight>cell.clientHeight+1) throw Error('Overflow '+cell.textContent);
    }
    return;
  }
  const boxes=[...root.querySelectorAll('text')].map(e=>{
    const {x,y,width,height}=e.getBBox();
    return {x,y,right:x+width,bottom:y+height,label:e.textContent};
  });
  const errors=window.collisions(boxes,width,+root.getAttribute('height'));
  if(errors.length){
    const a=errors[0];
    throw Error('Clipping or collision '+JSON.stringify(boxes.filter(b=>a.x<=b.right&&b.x<=a.right&&a.y<=b.bottom&&b.y<=a.bottom)));
  }
}

async function images(svg,dark){
  const bytes=new TextEncoder().encode(pdf(svg));
  const pages=parsePDF(bytes);
  if(pages.length!==1||!pages[0].texts.length) throw Error('Unreadable PDF');
  const blob=await png(svg,1,false,dark);
  const bitmap=await createImageBitmap(blob);
  if(bitmap.width!==1200||bitmap.height!==675) throw Error('Unreadable PNG');
  bitmap.close();
}

async function check(p,index){
  const {kind}=p.options;
  const table=kind==='table';
  const raw=JSON.stringify(p);
  const project=readProject(raw);
  if(JSON.stringify(project)!==raw) throw Error('Project changed on reload');
  // The HTML file is responsive. Open it once, use the data it contains
  // to draw each size and check its static fallback independently.
  const html=publication(project,project.options.geo).html;
  const page=parser.parseFromString(html,'text/html');
  const data=JSON.parse(page.querySelector('script[type="application/json"]').textContent);
  if(!page.querySelector('.image '+(table?'table':'svg'))||!page.scripts[1].textContent||
      JSON.stringify(data.table.rows)!==JSON.stringify(p.table.rows)) throw Error('Unreadable HTML');
  let count=0;
  const imagesToOpen=[];
  for(const width of [320,600,900]){
    try{
      const dark=(index+width/20)%2===1;
      frame.style.width=width+'px';
      if(table) frame.innerHTML=readerTable(data,dark);
      else{
        const svg=draw(data,width,dark,{features:data.features});
        const root=parser.parseFromString(svg,'image/svg+xml').documentElement;
        if(root.localName!=='svg'||root.querySelector('parsererror')||/NaN|Infinity/.test(svg)) throw Error('Unreadable SVG');
        frame.replaceChildren(root);
        imagesToOpen.push(images(svg,dark).catch(error=>{
          throw Error('Case '+index+' '+kind+' '+width+' '+error.message);
        }));
      }
      layout(frame.firstElementChild,width);
      count+=measurements(frame.firstElementChild,p);
    }catch(error){
      throw Error('Case '+index+' '+kind+' '+width+' '+error.message+'\n'+p.original);
    }
  }
  await Promise.all(imagesToOpen);
  return count;
}

window.batch=async(start,n)=>{
  let count=0;
  for(let i=start;i<start+n;i++){
    const p=sample(i);
    for(let k=0;k<kinds.length;k+=4){
      const results=await Promise.all(kinds.slice(k,k+4).map(async kind=>{
        const options={...p.options,kind};
        if(kind==='map') Object.assign(options,{region:'custom',mapNames:true,geo:districts(p.table.rows)});
        return check({...p,options},i);
      }));
      for(const result of results) count+=result;
    }
  }
  return count;
};
