// Run story.mjs first. Hold the scroll container between snap points and
// compare the end dot with the same observation on the way back.
import {pathToFileURL} from 'node:url';
import {checker} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';

const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const {check,done}=checker('Scrubbing a shared table in both directions');
const b=await startBrowser();
try{
  const url=pathToFileURL('out/stories-'+engine+'/wind.html').href;
  const p=await openPage(b,{url,width:390,height:844});
  await p.waitFor('document.querySelector(".story").dataset.ready==="true"');
  await p.eval('document.querySelector(".pages").style.scrollSnapType="none"');
  const stops=[2014,2015,2016.5,2018,2019.5,2020,2021,2023.5,2025];
  const saved=new Map();
  for(const year of [...stops,...stops.slice(0,-1).reverse()]){
    await p.eval('document.querySelector(".pages").scrollTop=document.querySelector(".chapter:nth-child(2)").offsetTop+document.querySelector(".pages").clientHeight*'+((year-2014)/11));
    await sleep(110);
    const result=await p.eval(`(()=>{
      const index=document.querySelector('.story').dataset.step;
      const canvas=document.querySelector('.chapter:nth-child('+index+') canvas');
      const w=canvas.width,h=canvas.height;
      const px=canvas.getContext('2d').getImageData(0,0,w,h).data;
      // A numeral may have a long vertical stem. Only a filled disk
      // contains a solid 5 by 5 patch at the tip of the coloured line.
      let right=0;
      const blue=(x,y)=>{
        const i=4*(y*w+x);
        return px[i+2]-px[i]>120;
      };
      for(let x=2;x<w-2;x++) for(let y=2;y<h-2;y++){
        if(!blue(x,y)) continue;
        let solid=true;
        for(let dx=-2;dx<=2;dx++) for(let dy=-2;dy<=2;dy++) if(!blue(x+dx,y+dy)) solid=false;
        if(solid) right=x;
      }
      return [document.querySelector('.year').textContent,right,canvas.toDataURL()];
    })()`);
    const [label,x,image]=result;
    const integer=Number.isInteger(year);
    check(integer?label===String(year):/interpolated/i.test(label)&&label.includes(Math.floor(year)),year+' year and interpolation notice',label);
    if(saved.has(year)) check(saved.get(year).image===image,'same picture when returning to '+year);
    else saved.set(year,{x,image});
  }
  for(const [year,{x}] of saved){
    const from=saved.get(2014).x,to=saved.get(2025).x;
    const expected=from+(to-from)*(year-2014)/11;
    check(to-from>90&&Math.abs(x-expected)<3,year+' dot advances with scroll',x+' vs '+expected.toFixed(1));
  }
  check(!p.outside().length&&!p.errors.length,'reader remains offline and error free');
}finally{await b.close()}
done();
