import {readFileSync} from 'node:fs';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {tags} from './tools.mjs';

const cases={
  profit:'Step,Amount\nRevenue,1250\nMaterials,-480\nWages,-390\nRent,-95\nEnergy,-41\nOther income,18\nProfit,262',
  budget:'Item,DKK m\nOpening balance,412\nTaxes,186\nGrants,54\nSchools,-121\nElder care,-97\nRoads,-38\nClosing balance,396',
  coords:'Station,Latitude,Longitude,Passengers\nKøbenhavn H,55.6727,12.5646,98000\nNørreport,55.6831,12.5716,165000\nAarhus H,56.1502,10.2045,23000\nOdense,55.4017,10.3866,20000\nAalborg,57.0430,9.9171,9000\nFredericia,55.5671,9.7409,7000',
  grades:'Grade,Pupils\n-3,14\n00,120\n02,610\n4,1240\n7,2100\n10,1330\n12,540',
  neg:'Month,Result\nJan,-12\nFeb,8\nMar,15\nApr,-4\nMay,22\nJun,-9',
  league:'Season,Red,Blue,Gold\n2022,2,1,7\n2023,1,2,3\n2024,2,3,1',
  salaries:'Person,Monthly pay\n'+Array.from({length:140},(_,i)=>'Worker '+(i+1)+','+(21500+i*230)).join('\n'),
  ages:'Age,Men,Women\n0–9,19,17\n10–19,21,22\n20+,56,59',
  cities:'City,Inhabitants\nCopenhagen,1370000\nAarhus,295000\nOdense,183000\nAalborg,121000\nEsbjerg,71000\nRanders,64000\nHorsens,63000\nKolding,62000\nVejle,61000\nRoskilde,53000',
  europe:'City,Visitors\nParis,17.4\nLondon,20.3\nRome,10.1\nIstanbul,20.2\nPrague,8.1\nReykjavik,1.3'
};
if(process.argv[2]) Object.assign(cases,JSON.parse(readFileSync(process.argv[2])));
const expected={profit:'waterfall',budget:'waterfall',coords:'places',grades:'vertical',neg:'vertical',league:'rank',
  salaries:'distribution',ages:'pyramid',cities:'places',europe:'places'};
const {check,done}=checker('Imported results and recommendations');
const browser=await startBrowser();
try{
  const p=await openPage(browser,{width:1280,height:800});
  async function paste(text){
    await p.click('#paste-start');
    await p.type('#clipboard',text);
    await p.click('#use-clipboard');
    await sleep(900);
  }
  for(const [name,text] of Object.entries(cases)){
    await paste(text);
    const cards=await p.eval('[...document.querySelectorAll("#choices button")].map(b=>b.dataset.chart)');
    check(cards[0]===expected[name]&&await p.value('#kind')===cards[0],name+' first suggestion',cards.join());
    const report=await p.text('#import-review');
    if(name==='profit') check(report.includes('Profit equals the running total')&&report.includes('Add as change'),'ambiguous balance is explained with an alternative',report);
    save('out/after/'+name+'.png',await p.screenshot());
    await p.key('Escape');
    await p.click('#quick-export');
    const svg=new TextDecoder().decode((await p.download('#exports [data-run=svg]')).bytes);
    save('out/after/'+name+'.svg',svg);
    const labels=tags(svg,'text').map(t=>t.text);
    if(name==='profit'||name==='budget'){
      const total=name==='profit'?262:396;
      const marks=tags(svg,'rect','bridge');
      check(marks.length===7&&marks.at(-1)['data-record']==='[6,0,'+total+']'&&!labels.includes('524'),name+' ends at '+total);
    }
    if(name==='coords'){
      const dots=tags(svg,'circle','place-dot');
      const x=dots.map(d=>+d.cx);
      check(dots.length===6&&Math.max(...x)-Math.min(...x)>300&&
        dots.every((a,i)=>dots.every((b,j)=>i===j||Math.hypot(a.cx-b.cx,a.cy-b.cy)>=+a.r+ +b.r)),'six separate station circles');
      check(tags(svg,'text','place-name').length===6&&labels.some(s=>s.includes('coast')),'named stations and coastline warning');
    }
    if(name==='grades') check(tags(svg,'text','name').map(t=>t.text).join(',')==='-3,00,02,4,7,10,12','original grade order and leading zeros');
    if(name==='salaries') check(tags(svg,'circle','sample').length===140,'all 140 salaries');
    if(name==='league'){
      const final=text.split('\n').at(-1).split(',').slice(1).map(Number);
      const points=tags(svg,'circle','rank').sort((a,b)=>a.cy-b.cy);
      check(final[JSON.parse(points[0]['data-record'])[0]]===1,'first place appears at the top');
    }
  }
  await paste('Item,Change\nShop,10\nWeb,20\nMarket,30');
  await p.click('#import-review button');
  check((await p.text('#import-review')).includes('Use as total'),'ambiguous row can be switched back to a subtotal');
  await p.key('Escape');
  await p.click('#quick-export');
  const adjusted=new TextDecoder().decode((await p.download('#exports [data-run=svg]')).bytes);
  check(tags(adjusted,'rect','bridge').at(-1)['data-record']==='[3,0,60]','explicit change brings the saved total to 60');
  await paste('City,Count\nOdense,10\nTown not listed,20\nAarhus,30');
  const warning=await p.text('#import-review');
  check(warning.includes('latitude and longitude for Town not listed')&&!warning.includes('Odense')&&!warning.includes('Aarhus'),
    'the report identifies just the missing town',warning);
  check(!p.errors.length&&!p.outside().length,'clean offline editor',p.errors.join());
}finally{await browser.close()}
done();
