import {parsePDF} from '../lib/pdfparse.mjs';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {tags,file} from './tools.mjs';
import {fixtures} from '../../tests/tables/fixtures.js';

const {check,done}=checker('Twelve tables through the editor');
const browser=await startBrowser();
const chrome=(process.env.ZERO_LINE_BROWSER||'chrome')==='chrome';
const folder='out/revision/';
const names=svg=>tags(svg,'text','place').map(t=>t.text);
const routes=svg=>tags(svg,'path','arrowhead');
const path=t=>t.d.match(/-?[\d.]+/g).map(Number);
function pdfWords(bytes){
  const pdf=new TextDecoder().decode(bytes);
  const chars=new Map([...pdf.matchAll(/^<([\da-f]{2})> <([\da-f]{4})>$/gm)].map(m=>[parseInt(m[1],16),String.fromCharCode(parseInt(m[2],16))]));
  return parsePDF(bytes).flatMap(page=>page.texts.map(t=>[...t.text].map(c=>chars.get(c.charCodeAt(0))).join(''))).join(' ');
}
try{
  for(const {text,kind,name} of fixtures('seventh.txt')){
    const id=name.split('/')[1];
    const p=await openPage(browser,{width:1280,height:860,panels:true});
    const shot=async label=>{
      await sleep(1450);
      if(chrome) save(folder+label+'.png',await p.screenshot());
    };
    try{
      await p.click('#start-again');
      await p.type('#paste-data',text);
      await p.click('#import-data');
      await shot(id);
      check(await p.value('#kind')===kind,id+' starts with '+kind);
      check((await p.text('#paste-start')).trim()==='Replace data',id+' offers to replace the data');
      const svg=await file(p);
      if(id==='cities'){
        const pins=tags(svg,'circle','marker');
        const x=pins.map(t=>+t.cx);
        check(Math.max(...x)-Math.min(...x)>200&&names(svg).length===5,'five named towns fill the map');
        check(new Set(pins.map(t=>t.fill)).size===2,'two signs');
      }
      if(id==='danish'||id==='refugees'){
        const n=id==='danish'?4:6;
        check(routes(svg).length===n&&names(svg).length===(id==='danish'?5:7),id+' has '+n+' arrows and all labels');
        if(id==='refugees') check((await file(p,'html')).includes('interior point in the largest part'),'country positions explained');
      }
      if(id==='flights'){
        const pairs=text.split('\n').slice(1).map(s=>s.split(',').slice(0,2));
        const list=tags(svg,'text','journey').map(t=>t.text).join(' ');
        check(routes(svg).length===5&&svg.includes('2 of 7 routes are on the other side'),'five routes face the reader');
        const pdf=pdfWords((await p.download('#pdf')).bytes);
        const html=await file(p,'html');
        for(const [key,words] of [['still',list],['PDF',pdf],['description',html]]){
          const links=pairs.map(pair=>pair.join(key==='description'?' to ':' → '));
          check(links.every(s=>words.includes(s)),key+' names every route',key==='description'?'':words.slice(-240));
        }
        await p.click('#preview [data-motion=play]');
        const slider='document.querySelector("#preview [data-motion=year]")';
        await p.waitFor('Number('+slider+'.value)>.1');
        await p.click('#preview [data-motion=play]');
        for(const [i,town] of ['Auckland','Sydney'].entries()){
          await p.eval(slider+'.focus()');
          await p.key('Home');
          for(let j=0;j<=i;j++) await p.key('ArrowRight');
          await sleep(380);
          check(names(await file(p)).includes(town),'tour visits '+town);
        }
      }
      if(id==='ride'){
        const track=tags(svg,'path','track');
        check(track.length===39&&new Set(track.map(t=>t.stroke)).size===5,'40 fixes, five speed colours');
        check(names(svg).includes('Start · 06:00')&&names(svg).includes('End · 09:54'),'short start and end times');
        await p.click('#preview [data-motion=play]');
        await sleep(800);
        const n=tags(await file(p),'path','track').length;
        check(n>0&&n<39,'Play advances along the track',n);
      }
      if(id==='gap'){
        const lines=tags(svg,'path','grid').map(path);
        check(tags(svg,'text').filter(t=>t.text==='2020').length===1&&svg.indexOf('class="watermark"')<svg.indexOf('class="grid"'),'one year behind grid');
        check(lines.length>=3&&new Set(lines.map(p=>p[1])).size===lines.length,'year leaves continuous grid lines');
      }
      if(id==='thirds'||id==='costs'){
        const title=id==='thirds'?'Ring':'Pie';
        if(id==='thirds') check((await p.text('#import-report')).includes('99.9%'),'rounding explained');
        await p.choose('#kind',title);
        await shot(id+'-'+title);
        const parts=await file(p);
        check(tags(parts,'path','slice').length===text.split('\n').length-1,title+' has a slice for each row');
        if(id==='costs') check(tags(parts,'text','value').every(t=>!t.text.includes('%')),'amounts stay amounts');
      }
      if(id==='folketing'){
        const dots=tags(svg,'circle','seat');
        check(dots.length===179&&new Set(dots.map(t=>t.fill)).size===13,'179 dots, 13 distinct parties');
        check(tags(svg,'text','party').length>=3,'large groups named at their seats');
        const pick='.party-colours input';
        check(await p.eval('document.querySelectorAll("'+pick+'").length')===13,'one colour field per party');
        await p.eval('(()=>{const e=document.querySelector("'+pick+'");e.value="#738291";e.dispatchEvent(new Event("change"))})()');
        check(tags(await file(p),'circle','seat').filter(t=>t.fill==='#738291').length===50,'recolour the first group');
      }
      if(id==='months'){
        await p.choose('#kind','Year circle');
        await shot('months-circle');
        const rings=tags(await file(p),'path','cycle');
        check(rings.length===3&&rings.every(r=>path(r).length===386),'16 equal angular steps per month');
      }
      if(id==='hours'){
        const hours=tags(svg,'rect','column');
        check(hours.length===24&&new Set(hours.map(t=>Math.round(+t.y + +t.height))).size===1,'all 24 hours on a single baseline');
        await p.choose('#kind','Circular bars');
        await shot('hours-radial');
        check(tags(await file(p),'path','radial').length===24,'24 radial bars');
      }
      check(!p.errors.length&&!p.outside().length,id+' offline',p.errors.join(', '));
    }finally{await p.close()}
  }
}finally{await browser.close()}
done();
