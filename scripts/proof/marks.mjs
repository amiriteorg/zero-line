import {pathToFileURL} from 'node:url';
import {checker,save} from '../lib/node-io.mjs';
import {startBrowser,openPage,sleep} from '../lib/person.mjs';
import {file} from './tools.mjs';

const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const {check,done}=checker('Inspecting a place on the globe');
const b=await startBrowser();
try{
  const p=await openPage(b,{panels:true,width:1280,height:800});
  await p.click('#start-again');
  await p.type('#paste-data','City,Change\nParis,18\nRome,8');
  await p.click('#import-data');
  await p.choose('#kind','Globe');
  await p.type('#centre','Paris');
  await p.eval('document.querySelector("#mark-details").parentNode.open=true');
  await p.type('#detailFields','City, Change');
  const path=save('out/seven/'+engine+'-places.html',await file(p,'html'));
  const q=await openPage(b,{url:pathToFileURL(path).href,width:390,height:844});
  await q.waitFor('document.querySelector("canvas")');
  await sleep(1450);
  const at=await q.eval(`(()=>{
    const canvas=document.querySelector('canvas'),box=canvas.getBoundingClientRect();
    const ctx=canvas.getContext('2d'),arc=ctx.arc;
    let centre;
    ctx.arc=function(x,y,r,...args){
      if(r>100) centre=[x+box.left,y+box.top];
      return arc.call(this,x,y,r,...args);
    };
    canvas.focus();
    canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}));
    ctx.arc=arc;
    return centre;
  })()`);
  const details=()=>q.eval('document.querySelector(".mark-card:not([hidden])")?.textContent||""');
  if(b.fingers){
    await q.touch(at);
    check((await details()).includes('City  Paris'),'finger reveals the place',await details());
    await q.key('Escape');
    await q.touch(at,[at[0]+55,at[1]]);
    check(!await details(),'dragging hides details');
    await q.key('Home');
  }
  await q.point(at);
  check((await details()).includes('Change  18'),'mouse reads the value',await details());
  await q.eval('document.querySelector("canvas").focus()');
  await q.key('Escape');
  check(!await details(),'Escape dismisses details');
  await q.eval("document.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',shiftKey:true}))");
  check((await details()).includes('City  Paris'),'keyboard reads the place',await details());
  check(!q.outside().length&&!q.errors.length&&!p.outside().length&&!p.errors.length,'offline with no script errors',JSON.stringify([...p.errors,...q.errors]));
}finally{await b.close()}
done();
