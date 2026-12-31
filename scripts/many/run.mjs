import {availableParallelism} from 'node:os';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
import {launch} from '../lib/chrome.mjs';
import {pathToFileURL} from 'node:url';
import {collisions} from '../proof/tools.mjs';

export async function many(total,start=0){
  if(!Number.isSafeInteger(total)||total<1||!Number.isSafeInteger(start)||start<0) throw Error('Use a positive count and nonnegative starting case.');
  const bundle=async(name,define={})=>(await build({
    entryPoints:[name],bundle:true,format:'iife',write:false,minify:true,target:'es2022',define
  })).outputFiles[0].text;
  const style=readFileSync('src/style.css','utf8');
  const readerCSS=readFileSync('src/article.css','utf8')+style.slice(style.indexOf('.reader{'));
  const code=await bundle('scripts/many/browser.js',{
    READER:JSON.stringify(await bundle('src/reader.js')),READER_CSS:JSON.stringify(readerCSS)
  });
  process.env.ZERO_LINE_SANDBOX='require';
  const concurrency=total>200?Math.min(3,Math.max(1,Math.floor(availableParallelism()/4))):1;
  const began=Date.now();
  let next=0,done=0,marks=0;
  async function worker(){
    const browser=await launch();
    try{
      await runPage(await browser.newPage());
    }finally{
      await browser.close();
    }
  }
  async function runPage(p){
    await p.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1});
    await p.eval('window.collisions='+collisions.toString()+';'+code);
    while(next<total){
      const i=next;
      const size=Math.min(5,total-i);
      next+=size;
      const values=await p.eval('window.batch('+(start+i)+','+size+')');
      marks+=values;
      done+=size;
      if(done===5||done%50===0||done===total){
        console.log(done,'tables,',done*42,'views,',marks,'values,',Math.round((Date.now()-began)/1000),'seconds');
      }
    }
  }
  await Promise.all(Array.from({length:concurrency},worker));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  await many(Number(process.argv[2]||3000),Number(process.argv[3]||0));
}
