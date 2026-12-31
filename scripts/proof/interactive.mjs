import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {file,tags,csv} from './tools.mjs';

const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const folder='out/interactive-'+engine;
const {check,done}=checker('Interactive editions in '+engine);
const years='Wind and solar over time';
const decade='A decade of change';
const mix='Europe’s electricity mix';
const parts=csv('mix-2025').flatMap(row=>row.slice(1)).filter(cell=>cell!=='').length;
const cases=[
  [years,'Lines','series',8],[years,'Area','series',8],[years,'Small multiples','series',8],
  [years,'Bars','bars',8],[decade,'Paired bars','grouped'],[decade,'Arrows','arrows'],[decade,'Connected dots','dots'],
  [years,'Columns','column',8],[mix,'Grouped columns','column',parts],['Denmark by source','Stacked columns','column',208],
  [mix,'Stacked bars','column',parts],['Electricity and carbon','Scatter plot','bubble'],
  ['All countries','Map','region'],['All countries','Reader table','value']
];
const b=await startBrowser();
try{
  const p=await openPage(b,{panels:true});
  for(const [sample,name,role,count] of cases){
    await p.choose('#example',sample);
    await p.choose('#kind',name);
    const svg=await file(p);
    let marks=svg.split('class="'+role+'"').length-1;
    if(name==='Small multiples'){
      const records=new Set(tags(svg,'path',role).map(t=>t['data-record']));
      if(await p.eval('!!document.querySelector("[data-motion=next]")')){
        await p.click('[data-motion=next]');
        for(const t of tags(await file(p),'path',role)) records.add(t['data-record']);
      }
      marks=records.size;
    }
    check((count?marks===count:marks>1)&&!svg.includes('NaN')&&svg.includes('Host Grotesk'),name+' draws vector marks',marks);
    if(name==='Bars'){
      const rect=tags(svg,'rect','bars');
      const labels=tags(svg,'text','value');
      const source=csv('wind-and-solar-by-year').at(-1).slice(1).map(Number);
      const pixels=+rect.find(r=>r['data-record']==='[0]').width/source[0];
      check(rect.every(r=>{
        const i=JSON.parse(r['data-record'])[0];
        return Math.abs(+r.width/pixels-source[i])<.001&&labels.some(t=>t['data-record']===r['data-record']&&t.text===source[i].toFixed(1)+'%');
      }),'all eight lengths and labels agree with the 2025 row');
      // During the transition the old drawing can still be on screen.
      await sleep(1900);
      await p.click('#preview canvas');
      check(await p.eval('document.activeElement?.textContent==="Highlight"'),'a settled bar opens its highlight controls');
      await p.key('ArrowLeft');
      check(await p.eval('document.activeElement===document.querySelector("#preview canvas")&&document.querySelector("#edit-mark").hidden'),'year key returns focus to the chart');
      const earlier=await file(p);
      check(tags(earlier,'text','year')[0].text==='2024'&&tags(earlier,'text','value').some(t=>t.text===csv('wind-and-solar-by-year').at(-2)[1]+'%'),'moving back one year saves 2024 values');
    }
    const html=await file(p,'html');
    const bytes=Buffer.byteLength(html.replaceAll(/data:font\/woff2;base64,[a-zA-Z0-9+/=]+/g,'').replace(/<script type="application\/json">.*?<\/script>/s,''));
    check(bytes<=120000&&html.includes('Geist Mono'),name+' article ≤120 kB without fonts and JSON',bytes);
    const url=pathToFileURL(save(folder+'/'+name+'.html',html)).href;
    const reader=await openPage(b,{url,width:390,height:844});
    await reader.front();
    await reader.waitFor('document.querySelector("figure[data-ready] canvas")');
    await sleep(1100);
    await reader.click('canvas');
    await reader.key('ArrowDown');
    const selected=await reader.text('[role=status]');
    check(selected&&await reader.eval('document.querySelector("table tbody").rows.length>1')&&!reader.errors.length&&!reader.outside().length,name+' keyboard selection and accessible table offline',selected);
    await reader.close();
    await p.front();
  }
  check(!p.errors.length&&!p.outside().length,'no errors or external requests',p.errors.join(' '));
}finally{await b.close()}
done();
