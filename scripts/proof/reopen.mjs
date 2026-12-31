// Give this proof previously built, self-contained editors. It saves a
// new file from each and then reopens it from the current first screen.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';
import {file,tags} from './tools.mjs';

const pages=process.argv.slice(2);
if(!pages.length) throw Error('Provide paths to previous builds.');
const {check,done}=checker('Previously saved projects');
const browser=await startBrowser();
try{
  const p=await openPage(browser,{width:1280,height:800,panels:true});
  for(const [index,path] of pages.entries()){
    const width=[900,600,320][index%3];
    const title='Earlier chart '+(index+1);
    const chosen=['#803c70','#004b64','#675911'][index%3];
    const old=await openPage(browser,{url:pathToFileURL(resolve(path)).href});
    await old.front();
    await old.click('[data-width="'+width+'"]');
    await old.type('#chart-title',title);
    await old.click('#colour-settings summary');
    await old.type('#color-1',chosen);
    await old.type('[data-cell="1:1"]','13.5');
    await old.click('#annotations summary');
    await old.choose('#anchor','2017');
    await old.type('#note','A saved note');
    const before=await file(old,'save-project');
    const original=JSON.parse(before);
    const filename=resolve(save('out/reopen/'+index+'.json',before));
    check(original.options.colors[1]===chosen&&original.view.width===width&&original.table.rows[1][1]===13.5&&
      !old.outside().length&&!old.errors.length,title+' customized and saved offline at '+width);
    await old.close();
    await p.front();
    await p.setFiles('#project-file',[filename]);
    await p.waitFor('document.querySelector("#chart-title").value==='+JSON.stringify(title));
    const after=JSON.parse(await file(p,'save-project'));
    check(isDeepStrictEqual(after.table.rows,original.table.rows)&&isDeepStrictEqual(after.corrections,original.corrections)&&
      isDeepStrictEqual(after.table.columns.map(c=>c.name),original.table.columns.map(c=>c.name)),title+' retains every number, name and correction');
    const drawing=await file(p);
    check(drawing.includes(title)&&drawing.includes(chosen)&&drawing.includes('A saved note')&&after.options.anchor===17&&drawing.includes('Host Grotesk')&&Number(tags(drawing,'svg')[0].width)===width&&
      isDeepStrictEqual(after.view,original.view)&&isDeepStrictEqual(after.options.colors,original.options.colors),title+' saved drawing keeps title, size and chosen colour');
    check(await p.eval("document.querySelector('#show-settings').offsetWidth>0&&!document.querySelector('#fixed-layout')"),title+' opens in the current editor');
  }
  check(!p.errors.length&&!p.outside().length,'no errors or external requests',p.errors.join(', '));
}finally{await browser.close()}
done();
