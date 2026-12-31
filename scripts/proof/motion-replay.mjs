import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {checker} from '../lib/node-io.mjs';
import {startBrowser} from '../lib/person.mjs';
import {stage} from './motion-stage.mjs';

const folder=process.argv[2]||'out/review';
const {check,done}=checker('Review films');
const samples=Array.from({length:5},(_,i)=>[39,103,145].map(k=>180*i+k)).flat();
const select='select='+samples.map(n=>'eq(n\\,'+n+')').join('+');
function decode(input,extra=[]){
  return execFileSync('ffmpeg',['-v','error','-threads','2','-i',input,...extra,'-f','rawvideo','-pix_fmt','rgb24','-'],{maxBuffer:64000000});
}

const browser=await startBrowser();
try{
  const p=await stage(browser,folder+'/replay');
  for(const [w,h] of [[390,844],[1280,800]]){
    for(const dark of [true,false]){
      const key=(dark?'night':'paper')+'-'+w;
      const base=folder+'/'+key;
      const decoded=decode(base+'.mp4',['-vf',select,'-fps_mode','passthrough']);
      const size=w*h*3;
      check(decoded.length===samples.length*size,key+' decodes all sampled frames');
      for(const [i,n] of samples.entries()){
        const file=base+'-frame-'+n+'.png';
        const bytes=await p.eval('stage.reel('+[n/30,w,h,dark].join(',')+');stage.encode()');
        check(readFileSync(file).equals(Buffer.from(bytes,'base64')),key+' '+n+' new render matches encoder input byte for byte');
        const png=decode(file);
        let sum=0;
        for(let j=0;j<size;j++) sum+=(png[j]-decoded[i*size+j])**2;
        const psnr=10*Math.log10(255**2*size/sum);
        check(psnr>=30,key+' '+n+' decoded H.264 image fidelity',psnr.toFixed(2)+' dB');
      }
    }
  }
}finally{
  await browser.close();
}
done();
