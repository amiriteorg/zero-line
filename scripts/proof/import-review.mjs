import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {size} from './tools.mjs';

const b=await startBrowser();
const {check,done}=checker('Import decisions');
try{
  const p=await openPage(b,{width:1280,height:800});
  const paste=async text=>{
    await p.click('#paste-start');
    await p.type('#clipboard',text);
    await p.click('#use-clipboard');
    await sleep(450);
  };
  const report=()=>p.text('#import-review');
  const data='Table 4: Bicycles sold\nYear,Rain,Snow\n2018,720,n/a\n2019,905,41\n2020,-,12\n2021,744,..\nSource: Trade body';
  for(const [w,h] of [[1280,800],[390,844]]){
    await size(p,w,h);
    await paste(data);
    await sleep(5200);
    const line=await report();
    check(line&&/3 cells/.test(line)&&line.includes('Rain')&&line.includes('Snow')&&line.includes('source'),w+' visible cell and title report persists',line);
    check((await p.value('#chart-title')).includes('Bicycles sold')&&await p.value('#source')==='Trade body',w+' uses supplied title and source');
    const before=await p.rect('#preview canvas');
    const tray=await p.rect('#previews');
    check(before.top+before.height<=tray.top+.5,w+' whole chart above tray');
    save('out/import-'+w+'.png',await p.screenshot());
    if(await p.eval('!!document.querySelector("#remove-captions")')){
      await p.click('#remove-captions');
      check(await p.value('#source')===''&&!(await p.value('#chart-title')).includes('Bicycles sold'),w+' one click removes detected captions');
    }
    await p.key('Escape');
    await sleep(400);
    check((await p.rect('#preview canvas')).height>before.height,w+' plot grows back');
  }
  for(const [text,expected,button,after] of [
    ['By;Antal\nAarhus;1.234\nOdense;2.345','dots for thousands','Read dots as decimals','dots for decimals'],
    ['Day,Count\n1/2/2024,9\n3/4/2024,4','day first','Use month first','month first'],
    ['North,24\nSouth,31','No headings detected','Use first row as headings',''],
    ['Name,Weight\nA,2 kg\nB,1 g','Weight converted to g']
  ]){
    await paste(text);
    const line=await report();
    check(line?.includes(expected)&&(!button||line.includes(button)),expected+' in the tray');
    if(button&&line?.includes(button)){
      await p.click('#import-review button');
      const decision=await p.eval("Array.from(document.querySelector('#import-review').childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ')");
      check(decision.includes(after)&&!decision.includes(expected),button+' updates the preview',decision);
    }
    await p.key('Escape');
  }
  check(!p.errors.length&&!p.outside().length,'clean offline import',p.errors.join(', '));
}finally{await b.close()}
done();
