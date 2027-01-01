import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';
import {file} from './tools.mjs';

const expected={
  life:[['South Korea','36th','6th'],['Switzerland','Sweden','Japan','84.41','84.06','84.04','0.37','Average  81.24']],
  heat:[['2024','1.28']],
  age:[['Women','80+','13.0%']],
  quakes:[['Chile','9.5'],['Chile','9.5','8.135']],
  trains:[['UK','1995','37.2','2019','82.6']],
  power:[['Coal','-15.85','Wind','14.81','2025']],
  births:[['1960','South Korea','5.99','2024','0.75']],
  carbon:[['Poland','591 g','Sweden','36 g','16.4×'],['Median  236']],
  cities:[['Urban','2007','50.4%']]
};
const {check,done}=checker('Evidence on the finished chart');
const browser=await startBrowser();
try{
  for(const [width,height] of [[320,800],[1440,900]]){
    const p=await openPage(browser,{url:pathToFileURL('dist/gallery.html').href,width,height});
    await p.waitFor('document.querySelectorAll("section.mounted").length===15');
    await p.eval('document.fonts.ready.then(()=>true)');
    for(const [id,views] of Object.entries(expected)){
      for(const [index,labels] of views.entries()){
        const end=views.length===1||index===1?1000:0;
        // Listen to the finished canvas commands. The data and the drawing
        // code are private to the page. Read actual painted colours too.
        const seen=await p.eval(`(()=>{
          const section=document.getElementById('${id}');
          const slider=section.querySelector('input');
          const canvas=section.querySelector('canvas');
          const ctx=canvas.getContext('2d');
          const names=[],dots=[];
          const text=ctx.fillText,arc=ctx.arc;
          ctx.fillText=function(label,x,y,...args){
            names.push([label,x,y]);
            return text.call(this,label,x,y,...args);
          };
          ctx.arc=function(x,y,r,...args){
            dots.push([x,y,r]);
            return arc.call(this,x,y,r,...args);
          };
          slider.value=${end};
          slider.dispatchEvent(new Event('input'));
          ctx.fillText=text;
          ctx.arc=arc;
          const blue=getComputedStyle(section).getPropertyValue('--blue').trim().toLowerCase();
          const scale=ctx.getTransform().a;
          const colours={};
          const lit=dots.filter(([x,y])=>{
            const rgb=ctx.getImageData(Math.floor(x*scale),Math.floor(y*scale),1,1).data;
            const hex='#'+[...rgb].slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');
            colours[hex]=(colours[hex]||0)+1;
            return hex===blue;
          });
          return {names,dots,lit,info:{blue,scale,w:canvas.width,client:canvas.clientWidth,colours}};
        })()`);
        const title=width+' '+id+' '+(index+1);
        const words=seen.names.map(([label])=>label).join('|');
        const mean=id==='life'&&index===1;
        const precision=!mean||seen.names.some(([label])=>label==='Average  81.24');
        check(precision&&labels.every(s=>words.includes(s)),title+' cited years, subjects and amounts',labels.join(', '));
        if(id==='quakes'&&index){
          const nine=seen.names.find(([s])=>Number(s)===9)?.[1];
          check(seen.dots.length===100&&seen.lit.length===5&&seen.lit.every(([x])=>x>nine)&&
            seen.dots.filter(([x])=>x>nine).length===5,title+' exactly five highlighted dots on the high side of nine',
            JSON.stringify({total:seen.dots.length,nine,info:seen.info,lit:seen.lit.length,right:seen.dots.filter(([x])=>x>nine).length}));
        }
        if(id==='carbon'&&!index) check(seen.lit.length===2,title+' two highlighted countries',JSON.stringify(seen.info));
      }
    }
    check(!p.errors.length&&!p.outside().length,width+' offline and error free',p.errors.join(', '));
    await p.close();
  }
  const editor=await openPage(browser,{panels:true,width:1280,height:800});
  await editor.click('#start-again');
  await editor.type('#paste-data','Group,Score\nNorth,76.45\nWest,79.70\nEast,83.95\nSouth,84.41');
  await editor.click('#import-data');
  await editor.choose('#kind','Bars');
  for(const name of ['Average','Target']){
    await editor.choose('#barGuide',name);
    if(name==='Target') await editor.type('#target','81.25');
    const svg=save('out/after2/'+name+'.svg',await file(editor));
    const page=await openPage(browser,{url:pathToFileURL(svg).href,width:1280,height:800});
    const result=await page.eval(`document.fonts.ready.then(()=>{
      const svg=document.querySelector('svg');
      const labels=[...svg.querySelectorAll('text')].map(t=>t.getBBox());
      const guides=[...svg.querySelectorAll('path.guide')].map(g=>g.getBBox());
      return [svg.querySelector('text.benchmark').textContent,guides.length,
        guides.some(g=>labels.some(r=>r.x<g.x+1&&r.x+r.width>g.x-1&&r.y<g.y+g.height&&r.y+r.height>g.y))];
    })`);
    check(result[0]===name+'  '+(name==='Target'?'81.25':'81.13')&&result[1]>0&&!result[2],
      name+' in the saved SVG clears every label',result.join(' '));
    await page.close();
    await editor.front();
  }
}finally{await browser.close()}
done();
