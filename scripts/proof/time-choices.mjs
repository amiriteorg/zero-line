import {openPage} from '../lib/person.mjs';
import {boxes,collisions,near,tags} from './tools.mjs';
import {timeTables} from './time-tables.mjs';

export async function timeChoices(b,check){
  const p=await openPage(b,{width:1280,height:800});
  await p.front();
  async function paste(name){
    await p.click('#paste-start');
    await p.type('#clipboard',timeTables[name]);
    await p.click('#use-clipboard');
    const cards=await p.eval("[...document.querySelectorAll('#choices button')].map(t=>t.dataset.chart)");
    const expected=name==='weather'?'small,table':'lines,small';
    check(cards.slice(0,2).join()===expected&&(name!=='weather'||cards.length===2)&&
      await p.value('#kind')===cards[0],name+' keeps time on the horizontal axis',cards.join());
    if(name==='population') await p.click('#choices [data-chart=small]');
    await p.key('Escape');
  }
  async function drawing(){
    await p.click('#quick-export');
    const {bytes}=await p.download('#exports [data-run=svg]');
    return new TextDecoder().decode(bytes);
  }
  await paste('rainfall');
  const rain=tags(await drawing(),'path','series');
  const counts=[0,1].map(i=>rain.filter(t=>t['data-record']==='['+i+']')
    .map(t=>t.d.match(/[ML]/g).length).join('/'));
  check(counts.join()==='2/1/1,2/2','rain and snow keep all eight observations and their gaps',counts.join());
  await paste('population');
  const people=await drawing();
  const labels=tags(people,'text','axis');
  const maxima=[0,1].map(i=>Math.max(...labels.filter(t=>t['data-record']==='['+i+']')
    .map(t=>Number(t.text.replaceAll(',','')))));
  check(maxima[0]>=1463865525&&maxima[1]>=398266&&maxima[1]<500000&&/each on its own scale/i.test(people),
    'the second card gives India and Iceland separate scales and tells readers',maxima.join(', '));
  await paste('accounts');
  await paste('weather');
  await p.click('#show-settings');
  const disabled=await p.eval("['lines','area','columns'].every(k=>document.querySelector('#kind option[value='+k+']').disabled)");
  check(disabled,'the settings also prevent a shared temperature and rain axis');
  await p.click('#show-settings');
  const svg=await drawing();
  const text=tags(svg,'text').map(t=>t.text).join(' ');
  const axes=tags(svg,'text','axis');
  const series=tags(svg,'path','series');
  const mapped=[[-4,2,6],[40,80,20]].every((values,i)=>{
    const line=series.find(t=>t['data-record']==='['+i+']');
    if(!line) return false;
    const points=line.d.match(/-?[\d.]+/g).map(Number);
    const ticks=axes.filter(t=>t['data-record']==='['+i+']').sort((a,b)=>a.y-b.y);
    if(ticks.length<2) return false;
    const top=ticks[0],bottom=ticks.at(-1);
    const span=+top.text-Number(bottom.text);
    return span>0&&span<=(i?100:20)&&values.every((v,k)=>
      near(points[2*k+1],+bottom.y+(v-Number(bottom.text))*(top.y-bottom.y)/span));
  });
  check(mapped&&text.includes('Temperature (°C)')&&text.includes('Rain (mm)')&&/each on its own scale/i.test(text),
    'six weather readings match their own labelled scales in the saved file');
  const root=tags(svg,'svg')[0];
  const issues=collisions(await boxes(p,svg),+root.width,+root.height);
  check(!issues.length,'no overlapping or clipped weather labels',issues.map(t=>t.label).join(', '));
  check(!p.errors.length&&!p.outside().length,'time charts stay offline and error-free');
  await p.close();
}
