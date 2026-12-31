import {writeFileSync,mkdirSync} from 'node:fs';
import {startBrowser} from '../lib/person.mjs';
import {checker} from '../lib/node-io.mjs';
import {stage} from './motion-stage.mjs';
import {editions} from './editions.mjs';

const engine=process.env.ZERO_LINE_BROWSER||'chrome';
const folder='out/editions-'+engine;
const {check,done}=checker('Chart editions in '+engine);
const b=await startBrowser();
mkdirSync(folder,{recursive:true});
try{
  const p=await stage(b,folder,editions);
  for(const [i,project] of editions.entries()){
    const name=project.options.kind;
    if(process.argv.length>2&&!process.argv.slice(2).includes(name)) continue;
    for(const [w,h] of [[390,844],[1280,800]]){
      for(const night of [true,false]){
        const key=name+'-'+w+'-'+(night?'night':'paper');
        const result=await p.eval(`Array.from({length:10},(_,k)=>{
          stage.show(${i},${w},${h},${night},k/9,0,k<2?.25+k*.45:1,k/9,undefined,k<9);
          return stage.inspect(stage.svg());
        })`);
        const issues=[...new Set(result.flatMap(r=>r.issues))];
        check(!issues.length&&result.every(r=>r.labels>=4)&&result.every(r=>r.minimum>=4.5),key+' readable at ten moments',issues.slice(0,8).join(', '));
        for(const [time,suffix] of [[1,''],[.53,'-moving']]){
          const image=await p.eval(`(()=>{stage.show(${i},${w},${h},${night},${time},0,1,.5,undefined,${time!==1});return stage.encode()})()`);
          writeFileSync(folder+'/'+key+suffix+'.png',Buffer.from(image,'base64'));
        }
      }
    }
  }
}finally{await b.close()}
done();
