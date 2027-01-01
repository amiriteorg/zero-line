import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';
import {pathToFileURL} from 'node:url';
import {tags,file} from './tools.mjs';

const {check,done}=checker('Comparison and editing controls');
const b=await startBrowser();
try{
  const p=await openPage(b,{panels:true,width:1280,height:800});
  async function paste(text){
    await p.click('#start-again');
    await p.type('#paste-data',text);
    if(text===sample){
      await p.click('#pending-paste-data summary');
      check((await p.text('#pending-paste-data')).includes('Min 3 · median 9 · mean 9.5 · max 17'),'summary available before drawing');
      await p.click('#pending-paste-data summary');
    }
    await p.click('#import-data');
  }
  async function output(name){
    const svg=await file(p);
    save('out/sixth/'+name+'.svg',svg);
    save('out/sixth/'+name+'.html',await file(p,'html'));
    return svg;
  }
  const sample='District,Value,Low,High\nA,13,10,16\nB,5,4,8\nC,17,15,20\nD,3,4,2';
  await paste(sample);
  await p.click('#distribution-review summary');
  check((await p.text('#summary-fields')).includes('Min 3 · median 9 · mean 9.5 · max 17'),'distribution of the first measurement');
  await p.choose('#kind','Bars');
  await p.choose('#metric','Value');
  await p.choose('#whiskerLow','Low');
  await p.choose('#whiskerHigh','High');
  await p.choose('#barGuide','Average');
  await p.choose('#highlight','B');
  await p.choose('#barOrder','As entered');
  const bars=await output('limits');
  const order=svg=>tags(svg,'text','name').sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>t.text).join(',');
  check(order(bars)==='A,B,C,D','input order');
  check(tags(bars,'text','benchmark')[0].text==='Average  9.5','average from four values');
  check(tags(bars,'path','whisker').length===3,'bar whiskers omit reversed bounds');
  check(tags(bars,'rect','bars').find(t=>t['data-record']==='[1]').fill!==tags(bars,'rect','bars').find(t=>t['data-record']==='[0]').fill,'category B has a different colour');
  await p.choose('#kind','Columns');
  await p.choose('#barOrder','Smallest first');
  const columns=await output('column-limits');
  check(order(columns)==='D,B,A,C'&&tags(columns,'path','whisker').length===3,'ascending columns with intervals');
  await p.type('#groupBelow','6');
  await p.type('#remainder','Rest');
  const grouped=await output('remainder');
  check(order(grouped)==='Rest,A,C'&&tags(grouped,'text','value').reduce((n,v)=>n+Number(v.text),0)===38,'three columns preserve the sum');
  await paste(sample);
  await p.choose('#kind','Lines');
  await p.click('#chart-options details summary');
  await p.click('#show-series-1');
  await p.choose('#highlight','High');
  const lines=await output('subset');
  check(tags(lines,'path','series').length===2&&tags(lines,'text').some(t=>t.text==='High')&&
    await p.eval('document.querySelectorAll("#data-grid tbody tr:first-child input").length===4'),'two of three series, source retained');
  await p.choose('#kind','Reader table');
  await p.click('#chart-options details summary');
  await p.type('#header-2','Range');
  await p.type('#header-3','Range');
  await p.choose('#highlight','B');
  await p.click('#formatting summary');
  await p.type('#display-unit','km');
  await p.choose('#display-digits','2');
  await p.type('#round-to','5');
  const path=save('out/sixth/fields.html',await file(p,'html'));
  const article=await openPage(b,{url:pathToFileURL(path).href});
  check(await article.eval('!!document.querySelector(".reader th[colspan=\\"2\\"]")'),'two columns under one group');
  check(await article.text('.reader tr.highlight th')==='B','highlighted row survives publication');
  check(await article.text('.reader tbody tr:first-child td')==='15.00 km','field precision, unit and rounding');
  await article.close();
  await paste('Country,Value\nFrance,13\nItaly,80');
  await p.choose('#kind','Map');
  await p.choose('#pin-place','France');
  const pin=svg=>tags(svg,'text','pin')[0];
  const before=pin(await file(p));
  await p.click('#pin-0-Right');
  const after=pin(await output('pinned'));
  check(after.text==='France  13'&&+after.x>+before.x,'move a region name and value together');
  const phone=await openPage(b,{width:390,height:844});
  await phone.click('#paste-start');
  await phone.type('#clipboard','Name,Value\nTown,"123');
  await phone.click('#pending-clipboard summary');
  check((await phone.text('#pending-clipboard')).includes('quotation mark'),'unfinished paste explains the missing quote');
  await phone.click('#pending-clipboard summary');
  await phone.type('#clipboard',sample);
  await phone.click('#pending-clipboard summary');
  const review=await phone.text('#pending-clipboard');
  check(review.includes('Min 3 · median 9 · mean 9.5 · max 17')&&
    await phone.eval('document.querySelector("#previews").hidden'),'phone summary before accepting the paste');
  save('out/sixth/paste-review.png',await phone.screenshot());
  await phone.click('#use-clipboard');
  await phone.waitFor('!document.querySelector("#previews").hidden');
  check(await phone.eval('document.querySelector("#pending-clipboard").hidden'),'next paste starts with an empty summary');
  check(!p.errors.length&&!phone.errors.length,'no editor exceptions',[...p.errors,...phone.errors].join());
}finally{
  await b.close();
}
done();
