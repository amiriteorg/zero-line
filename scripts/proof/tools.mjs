import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser, openPage, sleep} from '../lib/person.mjs';

export const csv=name=>readFileSync('examples/'+name+'.csv','utf8').trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
export const near=(a,b,tolerance=.5)=>Math.abs(a-b)<=tolerance;
export const file=async(p,id='svg')=>new TextDecoder().decode((await p.download('#'+id)).bytes);
export const points=el=>el.points.trim().split(/\s+/).map(pair=>pair.split(',').map(Number));
export const tags=(svg,tag,cls)=>[...svg.matchAll(new RegExp('<'+tag+' ([^>]+)>([^<]*)','g'))].map(m=>({
  text:m[2],...Object.fromEntries([...m[1].matchAll(/([\w:-]+)="([^"]*)"/g)].map(a=>[a[1],a[2]]))
})).filter(t=>!cls||t.class===cls);
// A downloaded still uses the space taken by playback in the editor.
// Read the live baseline from the pixels above the time control, then
// translate exported y coordinates using the top and bottom grid lines.
export async function screenY(p,svg){
  const grid=tags(svg,'path','grid').map(t=>t.d.match(/-?[\d.]+/g).map(Number));
  const top=Math.min(...grid.map(q=>q[1]));
  const bottom=Math.max(...grid.map(q=>q[3]));
  const base=await p.eval(`(()=>{
    const canvas=document.querySelector('#preview canvas');
    const box=canvas.getBoundingClientRect();
    const slider=document.querySelector('#preview [data-motion=year]');
    const limit=Math.floor((slider.getBoundingClientRect().top-box.top)*canvas.height/box.height);
    const ctx=canvas.getContext('2d');
    const w=canvas.width;
    const pixels=ctx.getImageData(0,0,w,limit).data;
    let best=-1,row=0;
    for(let y=Math.floor(limit/2);y<limit;y++){
      let total=0;
      for(let x=Math.floor(w*.12);x<w*.88;x+=3) if(Math.abs(pixels[4*(y*w+x)]-pixels[0])>54) total++;
      if(total>best){
        best=total;
        row=y;
      }
    }
    return (row+.5)*box.height/canvas.height;
  })()`);
  return y=>y>=bottom?base+(y-bottom):top+(y-top)*(base-top)/(bottom-top);
}

export async function size(p,width,height=900){
  await p.send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await p.eval('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
}
export const width=(p,n)=>p.click('[data-width="'+n+'"]');
export async function proof(n,title,run){
  const t=checker('Job '+n+' — '+title);
  const b=await startBrowser();
  const out=(name,data)=>save('out/job'+n+'/'+name,data);
  try{
    const p=await openPage(b,{width:1280,height:800,panels:true,printWidth:600});
    const shot=async name=>out(name+'.png',await p.screenshot());
    async function gallery(name){
      const samples=[];
      for(let theme=0;theme<2;theme++){
        for(const w of [320,600,900]){
          await width(p,w);
          samples.push(await p.eval("document.querySelector('#preview').innerHTML"));
        }
        await p.click('#switch-paper');
      }
      const css=await p.eval("document.querySelector('style').textContent");
      const path=out(name+'-views.html',`<!doctype html><meta charset="utf-8"><style>${css}
        body{display:grid;grid-template-columns:320px 600px 900px;gap:8px;background:#888}
        section{padding:0}section.dark{background:#171b21;--ink:#f3f5fa;--surface:#171b21;--border:#40464f;--muted:#b7c1ce;--paper:#101318;--accent:#7aceff;color:var(--ink)}svg{display:block}</style>`+
        samples.map((html,i)=>`<section class="${i>=3?'dark':''}">${html}</section>`).join(''));
      const page=await b.newPage(pathToFileURL(path).href);
      const h=await page.eval('document.body.offsetHeight');
      await size(page,1836,Math.min(h,7000));
      await sleep(100);
      out(name+'-views.png',await page.screenshot());
      await page.close();
    }
    await run({p,b,out,shot,gallery,check:t.check});
    t.check(!p.errors.length&&!p.outside().length,'no errors or external requests',[...p.errors,...p.outside()].join('; '));
  }finally{await b.close()}
  t.done();
}

// Measure the browser's actual glyph boxes on the exported drawing.
export async function boxes(p,svg){
  return p.eval(`(()=>{
    const root=new DOMParser().parseFromString(${JSON.stringify(svg)},'image/svg+xml').documentElement;
    document.body.append(root);
    const result=[...root.querySelectorAll('text')].map(e=>{
      const {x,y,width,height}=e.getBBox();
      return {x,y,right:x+width,bottom:y+height,label:e.textContent,cls:e.getAttribute('class')};
    });
    root.remove();
    return result;
  })()`);
}
export function collisions(boxes,w,h){
  return boxes.filter((a,i)=>a.x<0||a.y<0||a.right>w||a.bottom>h||boxes.slice(i+1).some(b=>a.x<=b.right&&b.x<=a.right&&a.y<=b.bottom&&b.y<=a.bottom));
}
export function scales(svg){
  const ticks=tags(svg,'text','ytick');
  const grid=tags(svg,'line','grid');
  const a=parseFloat(ticks[0].text), z=parseFloat(ticks.at(-1).text);
  const left=+grid[0].x1,right=+grid[0].x2;
  return {x:i=>left+(right-left)*i/25,y:v=>+grid[0].y1+(v-a)*(grid.at(-1).y1-grid[0].y1)/(z-a)};
}
