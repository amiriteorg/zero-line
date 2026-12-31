import {readdirSync,readFileSync} from 'node:fs';
import {checker} from '../lib/node-io.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';
import {timeTables} from './time-tables.mjs';
import {sample} from '../many/cases.js';

const {check,done}=checker('Chart recommendations after paste');
const cases={
  ...timeTables,
  parties:'Party,2021,2025\nRed,21,18\nBlue,12,16',
  countries:'Land,2020,2021,2022,2023,2024\nEast,5,6,7,8,9\nWest,10,9,7,6,3',
  regions:'Year,'+Array.from({length:25},(_,i)=>'Area '+i).join(',')+'\n'+[2020,2021].map(y=>y+(',4'.repeat(25))).join('\n'),
  cities:'City,Count\n'+Array.from({length:200},(_,i)=>'C'+i+','+i).join('\n'),
  prices:'Date,Price\n'+Array.from({length:1500},(_,i)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10)+','+i).join('\n'),
  units:'Town,Income ($),Age (years)\nA,123,60\nB,150,74',
  scale:'Town,Income,Life expectancy\nA,1100,80\nB,1400,70',
  dated:'Year,Income,Life expectancy\n2024,16000,78\n2025,19200,80'
};
for(const name of readdirSync('examples').filter(n=>n.endsWith('.csv'))){
  cases[name]=readFileSync('examples/'+name,'utf8');
}
if(process.argv[2]) Object.assign(cases,JSON.parse(readFileSync(process.argv[2],'utf8')));
for(let i=0;i<200;i++) cases['seed '+i]=sample(i).original;

const browser=await startBrowser();
try{
  const p=await openPage(browser,{width:1280,height:800});
  for(const [name,text] of Object.entries(cases)){
    const state=await p.eval(`(()=>{
      const paste=new DataTransfer();
      paste.setData('text/plain',${JSON.stringify(text)});
      const event=new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:paste});
      if(!event.clipboardData?.getData('text/plain')) Object.defineProperty(event,'clipboardData',{value:paste});
      document.body.dispatchEvent(event);
      const cards=[...document.querySelectorAll('#choices button')];
      const first=cards[0];
      return {
        chart:document.querySelector('#show-types').textContent,
        kinds:cards.map(b=>b.dataset.chart),
        visible:!!first?.offsetWidth,
        marked:cards.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.chart),
        focus:first===document.activeElement,
        title:first?.textContent,
        current:document.querySelector('#kind').value,
        drawn:!!document.querySelector('#preview canvas'),
        hint:document.querySelector('#import-review')?.textContent||'',
        error:document.querySelector('#notice').textContent||document.querySelector('#message').textContent
      };
    })()`);
    const {chart,kinds,visible,marked,focus,title,current,drawn,hint,error}=state;
    if(name==='nothing'||name==='oneword'){
      check(!visible&&!!error,name+' explains why no chart is available',error);
      continue;
    }
    const match=visible&&drawn&&focus&&kinds[0]===current&&marked.length===1&&marked[0]===current;
    check(match&&title===chart,name+' displays and marks the first card',[chart,title,...kinds].join(' / '));
    if(['units','scale'].includes(name)) check(kinds.join()==='scatter,table',name+' separates the scales',kinds.join());
    if(['dated','rainfall','population','accounts','dates'].includes(name)){
      check(kinds.slice(0,2).join()==='lines,small',name+' preserves time and offers individual scales second',kinds.join());
    }
    if(['weather','margins','wideWeather'].includes(name)){
      check(kinds.join()==='small,table',name+' gives unlike units separate panels or a table',kinds.join());
    }
    if(name==='wideYears') check(kinds[0]==='arrows','year headings still compare the two ends',kinds.join());
    if(name==='prices') check(!hint.includes('long list'),'no list warning for dates');
    if(name==='cities') check(hint.includes('searchable table'),'table suggestion for a long list');
  }
  check(!p.errors.length&&!p.outside().length,'offline, no page errors',p.errors.join(', '));
}finally{await browser.close()}
done();
