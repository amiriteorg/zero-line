import {sleep} from '../lib/person.mjs';
import {csv,file,tags,screenY} from './tools.mjs';

// The picture gives the location, the CSV gives the expected reading.
// No editor state or layout function is available to this test.
export async function timeline(p,check){
  await p.click('#start-again');
  await p.click('#quick-export');
  await p.choose('#print-size','Fit the screen');
  await p.key('Escape');
  await sleep(1450);
  const control='[data-motion=year]';
  const selector='document.querySelector("[data-motion=year]")';
  const rows=csv('wind-and-solar-by-year');
  const svg=await file(p);
  const line=tags(svg,'path','series').find(t=>t['data-record']==='[0]');
  const points=line.d.match(/-?[\d.]+/g).map(Number);
  const box=await p.rect('#preview canvas');
  const i=18;
  const liveY=await screenY(p,svg);
  await p.point([box.left+points[2*i],box.top+liveY(points[2*i+1])]);
  const reading=await p.text('#preview [role=status]');
  check(+await p.value(control)===i&&reading.includes('Denmark '+rows[i][1]+'%'),'pointing at the 2018 Danish point selects that year and its actual percentage',reading);
  await p.key('Escape');
  await p.eval(selector+'.focus()');
  const before=+await p.value(control);
  await p.key('ArrowLeft');
  const after=+await p.value(control);
  const back=await file(p);
  check(before>0&&after===before-1&&tags(back,'text','year')[0].text===rows[after][0]&&tags(back,'text','value').some(t=>t.text===rows[after][1]+'%'),'left arrow moves one observation back and saves its displayed year and value',before+' to '+after);
  await p.click('#start-again');
  await sleep(1150);
  const last=+await p.value(control);
  await p.click('[data-motion=play]');
  await sleep(280);
  const replay=+await p.value(control);
  check(last===25&&replay>0&&replay<last&&await p.eval('document.querySelector("[data-motion=play]").getAttribute("aria-label")==="Pause"'),'Play at the last year restarts and advances the timeline',last+' to '+replay);
}
