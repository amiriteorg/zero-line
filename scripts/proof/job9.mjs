import {pathToFileURL} from 'node:url';
import {proof,csv,file,tags,collisions,size} from './tools.mjs';
import {launch} from '../lib/chrome.mjs';
import {sleep} from '../lib/person.mjs';
function contrast(a,b){
  const light=hex=>.05+hex.slice(1).match(/../g).reduce((sum,c,i)=>{
    const v=parseInt(c,16)/255;
    return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
  },0);
  return Math.max(light(a)/light(b),light(b)/light(a));
}
async function tree(p,url){
  // BiDi and WKWebView here expose DOM nodes only. Check their actual
  // downloaded files with a fresh sandboxed Chromium accessibility tree.
  if(!process.env.ZERO_LINE_BROWSER||process.env.ZERO_LINE_BROWSER==='chrome') return p.send('Accessibility.getFullAXTree');
  const browser=await launch();
  try{
    const page=await browser.newPage(url);
    await page.waitFor("document.querySelector('[data-ready]')");
    return await page.send('Accessibility.getFullAXTree');
  }finally{await browser.close()}
}
await proof(9,'Accessibility',async({p,check,out,shot,gallery})=>{
  const draft='Denmark has the most in 2025, 71.0 %';
  const review=await p.text('#review');
  check(review.includes('Missing description')&&review.includes(draft),'missing description warning includes a correct data-based draft');
  await p.click('#draft');
  await p.choose('#focus','All lines');
  await p.click('#colour-settings summary');
  await p.type('#color-1','#bc3434');
  await p.type('#color-2','#368842');
  check(contrast('#bc3434','#368842')>1.2&&/Denmark and Germany.*red-blind and green-blind/.test(await p.text('#review')),'perceptually close red and green with different luminance are flagged by name');
  await p.type('#color-1','#ff0000');
  await p.type('#color-2','#009400');
  const problem=await p.text('#review');
  check(/Denmark and Germany.*red-blind and green-blind/.test(problem)&&contrast('#ff0000','#009400')<1.01,'both names and types of colour blindness reported for equal lightness');
  await shot('red-and-green');
  await p.click('#fix');
  await shot('checked');
  check((await p.text('#review')).includes('No issues')&&(await p.value('#description'))===draft,'one click repairs the colours and keeps the description');
  for(const kind of ['Lines','Bars']){
    if(kind==='Bars') await p.choose('#example','A decade of change');
    for(let i=0;i<2;i++){
      const svg=await file(p);
      const bg=tags(svg,'rect')[0].fill;
      const marks=kind==='Lines'?tags(svg,'polyline','series').map(t=>t.stroke):tags(svg,'rect','bar').map(t=>t.fill);
      check(marks.length===(kind==='Lines'?8:27)&&marks.every(c=>contrast(c,bg)>=3)&&tags(svg,'text').every(t=>contrast(t.fill,bg)>=4.5),kind+' against '+bg+', marks at least 3 and text at least 4.5');
      if(kind==='Lines') check(new Set(marks).size===8&&marks[0]!==marks[1]&&!marks.includes('#ff0000'),'eight distinct colours after repair');
      await p.click('#switch-paper');
    }
    if(kind==='Lines') await gallery('checked');
  }
  await p.click('#publication-theme summary');
  await p.choose('#typeface','Serif');
  await p.choose('#accent','Copper');
  await p.type('#theme-name','Weekend');
  await p.click('#save-theme');
  await p.choose('#example','Wind and solar over time');
  const before=await file(p);
  await p.choose('#saved-themes','Weekend');
  const themed=await file(p);
  check(!before.includes('Times New Roman')&&themed.includes('Times New Roman')&&tags(themed,'polyline','series')[0].stroke==='#a34105'&&(await file(p,'pdf')).includes('/Times-Bold'),'saved theme reapplies type and accent to a different project and its print export');
  await gallery('weekend');
  await p.click('#reset-theme');
  await p.click('#draft');
  const url=pathToFileURL(out('accessible.html',await file(p,'html'))).href;
  await p.goto(url);
  await p.waitFor("document.querySelector('figure[data-ready]')");
  const {nodes}=await tree(p,url);
  out('what-a-screen-reader-gets.txt',nodes.map(n=>n.role.value+' '+n.name?.value).join('\n'));
  const cells=nodes.filter(n=>n.role.value==='cell').map(n=>n.name.value);
  const expected=csv('wind-and-solar-by-year').flatMap(row=>row.slice(1).map(v=>v+' %'));
  check(cells.length===208&&cells.every((v,i)=>v===expected[i]),'Chromium accessibility tree contains all 208 values in reading order',cells.length+' cells');
  check(nodes.some(n=>n.name?.value===draft)&&nodes.some(n=>n.role.value==='table'&&n.name.value.includes('Denmark leads')),'accessible title and description');
  await p.key('Tab');
  check(await p.eval("document.activeElement.matches('svg')"),'Tab reaches chart');
  await p.key('ArrowRight');
  const read=await p.text('.reading');
  check(read.includes('2001')&&read.includes('Denmark 11.5 %')&&await p.eval("document.querySelector('.reading').getAttribute('aria-live')==='polite'"),'arrow announces next year and values');
  check(await p.eval("!document.querySelector('.resize')"),'no chart-specific text size control');
  await p.eval("document.documentElement.style.fontSize='200%'");
  for(const w of [320,600,900]){
    await size(p,w,1200);
    await sleep(250);
    const {boxes,height,minimum}=await p.eval(`(()=>{
      const svg=document.querySelector('svg');
      const labels=[...svg.querySelectorAll('text')];
      const boxes=labels.map(t=>{
        const {x,y,width,height}=t.getBBox();
        return {x,y,right:x+width,bottom:y+height,label:t.textContent};
      });
      return {boxes,height:svg.viewBox.baseVal.height,minimum:Math.min(...labels.map(t=>t.getScreenCTM().a*parseFloat(getComputedStyle(t).fontSize)))};
    })()`);
    const hit=collisions(boxes,w/2,height);
    check(minimum>=23.99&&!hit.length,w+' px, letters twice as large with no clipping or collisions',hit.map(t=>t.label).join(','));
    await shot('large-'+w);
  }
});
