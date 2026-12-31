import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {parsePDF} from '../lib/pdfparse.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';
import {file,tags,boxes,collisions} from './tools.mjs';
import {unitCases} from './unit-cases.mjs';

const {check,done}=checker('Units in names, values, print and reader files');
const browser=await startBrowser();
try{
  const p=await openPage(browser,{width:1280,height:800,panels:true});
  for(const [language,cases] of Object.entries(unitCases)){
    for(const [j,[name,unit]] of cases.entries()){
      const id=language+'-'+j;
      const label=id+' '+name;
      const data='Name;2021;2025\n'+name+';31;45';
      const suffix=unit?' '+unit:'';
      const visible=unit==='%'?'%':suffix;
      const expected=['31'+suffix,'45'+suffix];
      const shown=['31'+visible,'45'+visible];
      await p.click('#start-again');
      await p.type('#paste-data',data);
      await p.click('#import-data');
      const cells=await p.eval("[...document.querySelectorAll('#data-grid tbody input')].map(e=>e.value)");
      check(cells.join(';')===name+';31;45'&&await p.value('#kind')==='arrows',label+' in the grid and on arrows');
      await p.click('#draft');
      const draft=await p.value('#description');
      const svg=await file(p);
      const text=cls=>tags(svg,'text',cls).map(t=>t.text);
      const axis=text('axis');
      const [root]=tags(svg,'svg');
      const clashes=collisions(await boxes(p,svg),+root.width,+root.height);
      check(text('name').join(' ')===name&&text('start-value')[0]===shown[0]&&text('value')[0]===shown[1]&&
        tags(svg,'path','arrows').length===1&&!clashes.length,label+' SVG labels and arrow',clashes.map(t=>t.label).join(', '));
      check(axis.length>0&&axis.every(s=>s.replace(/^-?\d+(?:\.\d+)?/,'')===visible),label+' axis',axis.join(', '));
      const [pdf]=parsePDF((await p.download('#pdf')).bytes);
      check([...shown,...axis].every(s=>pdf.texts.some(t=>t.text===s)),label+' PDF amounts and ticks');
      check(draft.includes(name)&&expected.every(s=>draft.includes(s+' ('))&&svg.includes('<desc>'+draft+'</desc>'),label+' screen-reader description',draft);
      await p.choose('#kind','Reader table');
      const table=await file(p);
      check(tags(table,'text','value')[0]?.text===shown[1],label+' chart table');
      const html=await file(p,'html');
      const path=save('out/units/'+id+'.html',html);
      const reader=await openPage(browser,{url:pathToFileURL(path).href});
      try{
        await reader.waitFor("document.querySelector('figure[data-ready] .reader tbody tr')");
        const result=await reader.eval(`(()=>{
          const cells=s=>[...document.querySelector(s+' tbody tr').cells].map(t=>t.textContent);
          return [cells('.reader'),cells('.alternative'),document.querySelector('.alternative p').textContent];
        })()`);
        check(result[2]===draft&&result.slice(0,2).every(r=>r.join(';')===[name,...expected].join(';'))&&
          !reader.errors.length&&!reader.outside().length,label+' offline reader and accessible table',result[0].join(' · '));
      }finally{
        await reader.close();
        await p.front();
      }
    }
  }
  check(!p.errors.length&&!p.outside().length,'no editor errors or outside requests',p.errors.join(', '));
}finally{
  await browser.close();
}
done();
