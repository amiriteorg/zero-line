// Review renders use a private clock. ffmpeg only muxes and encodes the
// canvas output here. It is not part of the editor or the saved article.
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync,mkdirSync} from 'node:fs';
import {stage} from './motion-stage.mjs';
import {startBrowser} from '../lib/person.mjs';
import {examples} from './motion-examples.mjs';

const folder=process.argv[2]||'out/review';
mkdirSync(folder,{recursive:true});
const b=await startBrowser();
try{
  const p=await stage(b,folder);
  async function sample(command){
    const data=await p.eval(command+';stage.encode()');
    return Buffer.from(data,'base64');
  }
  for(const [w,h] of [[390,844],[1280,800]]){
    for(const dark of [true,false]){
      const key=(dark?'night':'paper')+'-'+w;
      if(process.argv[3]&&key!==process.argv[3]) continue;
      const base=folder+'/'+key;
      for(const [index,example] of examples.entries()){
        const png=await sample('stage.show('+[index,w,h,dark,1].join(',')+')');
        writeFileSync(base+'-'+example.options.kind+'.png',png);
      }
      const filename=base+'.mp4';
      const proc=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','png','-i','-',
        '-c:v','libx264','-preset','veryfast','-threads','3','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',filename],
        {stdio:['pipe','ignore','inherit']});
      const exit=once(proc,'exit');
      try{
        for(let i=0;i<900;i++){
          const frame=await sample('stage.reel('+[i/30,w,h,dark].join(',')+')');
          if([39,103,145].includes(i%180)) writeFileSync(base+'-frame-'+i+'.png',frame);
          if(!proc.stdin.write(frame)) await once(proc.stdin,'drain');
        }
      }finally{
        proc.stdin.end();
      }
      if((await exit)[0]!==0) throw Error('Video encoding failed');
      const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',filename])).streams[0];
      if(+info.duration!==30||+info.nb_frames!==900||info.width!==w||info.height!==h||info.r_frame_rate!=='30/1'){
        throw Error('Unexpected format '+JSON.stringify(info));
      }
      console.log(filename,info.nb_frames+' frames',info.duration+' seconds');
    }
  }
}finally{
  await b.close();
}
