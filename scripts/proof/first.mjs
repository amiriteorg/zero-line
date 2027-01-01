import {checker} from '../lib/node-io.mjs';
import {startBrowser,openPage} from '../lib/person.mjs';
import {fixtures} from '../../tests/tables/fixtures.js';

const {check,done}=checker('First card after each paste');
const browser=await startBrowser();
try{
  const p=await openPage(browser,{width:1280,height:800});
  for(const {name,text,kind,reason} of [...fixtures(),...fixtures('seventh.txt')]){
    const result=await p.eval(`(()=>{
      const paste=new DataTransfer();
      paste.setData('text/plain',${JSON.stringify(text)});
      const event=new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:paste});
      if(!event.clipboardData?.getData('text/plain')) Object.defineProperty(event,'clipboardData',{value:paste});
      document.body.dispatchEvent(event);
      const first=document.querySelector('#choices button');
      return {
        first:first?.offsetWidth?first.dataset.chart:null,
        selected:first?.getAttribute('aria-pressed')==='true',
        current:document.querySelector('#kind').value,
        drawn:!!document.querySelector('#preview canvas'),
        notice:document.querySelector('#notice').textContent,
        waterfall:!!document.querySelector('#kind option[value=waterfall]')
      };
    })()`);
    const ok=kind==='refuse'?!result.first&&!!result.notice:
      result.first===kind&&result.selected&&result.current===kind&&result.drawn;
    check(ok,name+' → '+kind+'. '+reason,ok?'':JSON.stringify(result));
    if(name==='plain/change') check(!result.waterfall,'the menu excludes a sum of percentages');
  }
  check(!p.errors.length&&!p.outside().length,'clean offline editor',p.errors.join(', '));
}finally{await browser.close()}
done();
