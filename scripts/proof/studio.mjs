import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {tags,size} from './tools.mjs';

const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const folder='out/studio-'+engine;
const {check,done}=checker('Full screen editor in '+engine);
const b=await startBrowser();
const table='Year,North,West,South\n2021,12,22,18\n2022,20,19,23\n2023,28,21,24\n2024,33,23,26\n2025,44,28,24';
const title='North takes the lead';
try{
  const p=await openPage(b,{width:1280,height:800});
  const shot=async label=>save(folder+'/'+label+'.png',await p.screenshot());
  const shown=selector=>p.eval('!!document.querySelector('+JSON.stringify(selector)+')?.offsetWidth');
  const saveAs=async id=>{
    await p.click('#quick-export');
    return new TextDecoder().decode((await p.download('#exports [data-run="'+id+'"]')).bytes);
  };
  await sleep(1100);
  await shot('opening');
  for(const [w,h] of [[1280,800],[390,844]]){
    await size(p,w,h);
    await sleep(500);
    const canvas=await p.rect('#preview canvas');
    check(canvas.width===w&&canvas.height>h*.8&&await p.text('#paste-start')==='Paste a table.'&&
      await p.eval('document.documentElement.scrollWidth===innerWidth&&document.documentElement.scrollHeight<=innerHeight+1'),
      w+' chart and paste action fit the first screen',canvas.width+' × '+canvas.height);
    await p.click('#switch-paper');
    await shot('other-theme-'+w);
    await p.click('#switch-paper');
    if(w===1280){
      await p.eval(`(()=>{
        const data=new DataTransfer();
        data.setData('text/plain',${JSON.stringify(table)});
        const event=new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true});
        // Firefox discards clipboardData in the synthetic event constructor.
        if(!event.clipboardData?.getData('text/plain')) Object.defineProperty(event,'clipboardData',{value:data});
        document.body.dispatchEvent(event);
      })()`);
    }else{
      await p.click('#paste-start');
      await p.type('#clipboard',table);
      await p.click('#use-clipboard');
    }
    await sleep(1150);
    await shot('choices-'+w);
    const charts=await p.eval(`[...document.querySelectorAll('#previews canvas')].map(c=>c.toDataURL().length)`);
    check(charts.length===3&&new Set(charts).size===3&&charts.every(n=>n>3000)&&await shown('[data-chart=bars]'),w+' three distinct pictures after pasting',charts.join(', '));
    if(w===1280){
      await p.key('Escape');
      const lineSVG=await saveAs('svg');
      const section=tags(lineSVG,'path','series').find(t=>t['data-record']==='[0]').d;
      const coords=section.match(/-?[0-9.]+/g).map(Number);
      const canvas=await p.rect('#preview canvas');
      await p.point([canvas.left+(coords[4]+coords[6])/2,canvas.top+(coords[5]+coords[7])/2]);
      check(await shown('#edit-mark button')&&(await p.text('#edit-mark')).includes('North'),'line between observations opens series settings');
      await p.key('Escape');
      await p.click('#show-types');
      await p.click('#edit-mark button');
    }
    await p.click('[data-chart=bars]');
    await p.type('#headline',title);
    await p.click('#edit-mark button');
    await sleep(1450);
    await shot('chosen-'+w);
    const svg=await saveAs('svg');
    const words=tags(svg,'text');
    check(words.some(t=>t.text===title)&&tags(svg,'rect','bars').length===3&&['44','28','24'].every(v=>words.some(t=>t.text===v)),w+' chosen bars, source values and headline in saved SVG');
    const at=async item=>{
      const c=await p.rect('#preview canvas');
      await p.point([c.left+Number(item.x)+3,c.top+Number(item.y)]);
    };
    await at(words.find(t=>t.class==='title'));
    check(await shown('#headline')&&await p.value('#headline')===title,w+' headline can be edited in place');
    await p.key('Escape');
    await at(words.find(t=>t.class==='name'&&t.text==='West'));
    check(await shown('#edit-mark button')&&(await p.text('#edit-mark')).includes('West'),w+' clicking a name opens its settings');
    await p.click('#edit-mark button');
    const changed=await saveAs('svg');
    check(tags(changed,'rect','bars').some(r=>r['data-record']==='[1]'&&['#2457ad','#5b8def'].includes(r.fill)),w+' highlighted bar has the accent in the saved file');
    const axis=words.find(t=>t.class==='axis');
    await at(axis);
    check(await shown('#quick-decimals'),w+' axis opens number settings');
    await p.choose('#quick-decimals','2');
    const precision=await saveAs('svg');
    check(tags(precision,'text','value').every(t=>/\.00$/.test(t.text)),w+' axis settings reach the values');
    const html=await saveAs('html');
    const url=pathToFileURL(save(folder+'/article-'+w+'.html',html)).href;
    const r=await openPage(b,{url,width:w,height:h});
    await r.front();
    await r.waitFor('document.querySelector("figure[data-ready] canvas")');
    check(await r.eval('document.title==="North takes the lead"&&document.querySelector("tbody").rows.length===5&&document.querySelector("tbody").rows[4].cells[1].textContent==="44"')&&!r.outside().length&&!r.errors.length,w+' article opens offline with its five source rows');
    await r.close();
    await p.front();
    await p.click('#show-settings');
    await p.waitFor('document.querySelector("#settings-panel").getBoundingClientRect().right<=innerWidth+1');
    const focus=await p.eval('document.activeElement.closest("#settings-panel")!==null');
    check(focus,w+' keyboard focus goes to the panel',await p.eval('document.activeElement.outerHTML.slice(0,70)'));
    await p.key('Escape');
    check(await p.eval('document.activeElement.id==="show-settings"'),w+' Escape returns focus');
  }
  check(!p.errors.length&&!p.outside().length,'no errors or external requests',p.errors.join(' '));
}finally{await b.close()}
done();
