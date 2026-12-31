import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tags} from './tools.mjs';
import {stories} from './story-examples.mjs';

function strip(file,filter){
  return execFileSync('ffmpeg',['-v','error','-threads','2','-i',file,'-filter_threads','1',
    '-vf',filter,'-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:30000000});
}

export function printSize(check,svg,screen){
  const ratio=screen/+tags(svg,'svg')[0].width;
  const min=items=>Math.min(...items.map(t=>t['font-size']*ratio));
  const names=min(tags(svg,'text','name'));
  const all=min(tags(svg,'text'));
  check(all>=11&&names>=13&&Number.isFinite(names),'smallest type and name at '+screen+' px',all.toFixed(2)+' / '+names.toFixed(2));
}

export function startTime(check,movie,w,svg){
  const ratio=w/+tags(svg,'svg')[0].width;
  const row=tags(svg,'text','name').find(t=>t.text==='North');
  const y=Math.floor(row.y*ratio);
  const x=Math.round(tags(svg,'text','axis')[0].x*ratio);
  const samples=strip(movie,'crop=iw:2:0:'+y);
  const ends=[];
  for(let offset=0;offset<samples.length;offset+=6*w){
    let tip=x+4;
    while(tip<w&&samples[offset+3*tip+2]-samples[offset+3*tip]>88) tip++;
    ends.push(tip);
  }
  const first=ends.findIndex(t=>t>ends[0]+2);
  const final=ends.findIndex(t=>t>=ends.at(-1)-2);
  check(first>0&&first<=45&&final-first>ends.length/2&&Math.abs(ends.length-final-90)<=3,
    'first bar motion, movement and final hold in seconds',[first,final-first,ends.length-final].map(n=>(n/30).toFixed(2)).join(', '));
}

// Decode a narrow strip at the expected x position. Its centre column
// contains the full-height endpoint disk. Read its y position independently
// of the renderer and check all three traces throughout the passage.
export function passage(check,base,movie,w,h){
  const svg=readFileSync(base+'-middle.svg','utf8');
  const ratio=w/+tags(svg,'svg')[0].width;
  const ticks=tags(svg,'text','tick');
  const axis=tags(svg,'text','axis').sort((a,b)=>a.text-b.text);
  const left=ticks[0].x*ratio;
  const span=(ticks.at(-1).x-ticks[0].x)*ratio;
  const zero=axis[0].y*ratio;
  const unit=(zero-axis.at(-1).y*ratio)/+axis.at(-1).text;
  const data=stories[0].steps[0].data.split('\n').slice(1).map(s=>s.split(',').map(Number));
  for(const [start,count,offset] of [[240,253,0],[672,199,14]]){
    const x=(left-4+span*offset/25)+'+n*'+span/450;
    const pixels=strip(movie,'trim=start_frame='+start+':end_frame='+(start+count)+',crop=8:ih:'+x+':0');
    const invalid=[];
    let maxError=0;
    for(let i=0;i<count;i++){
      const time=offset+i/18;
      const row=data[Math.floor(time)],next=data[Math.ceil(time)];
      const target=c=>row[c]+(time%1)*(next[c]-row[c]);
      const focus=offset&&i>=99?3:1;
      const hits=[];
      const lit=new Uint8Array(h);
      for(let y=Math.floor(zero-unit*30);y<=zero+5*ratio&&y<h;y++){
        const j=((i*h+y)*8+4)*3;
        if(pixels[j+2]-pixels[j]>80) hits.push(y);
        if(pixels[j+2]>100) lit[y]=1;
      }
      const measured=(zero-(hits[0]+hits.at(-1)+1)/2)/unit;
      const error=Math.abs(measured-target(focus))*unit;
      maxError=Math.max(error,maxError);
      const visible=[1,2,3].every(c=>{
        const y=Math.floor(zero-target(c)*unit);
        return lit[y]||lit[y-1]||lit[y+1];
      });
      if(!visible||!(error<=ratio*1.6)||hits.length<ratio*6) invalid.push(start+i);
      if([9,45,72,99,129,171,189].includes(i)){
        check(error<=ratio*1.6,'frame '+(i+start)+' · '+(2000+time).toFixed(2)+' expected '+target(focus).toFixed(3),measured.toFixed(3));
      }
    }
    check(!invalid.length&&pixels.length===count*h*24,'all '+count+' frames follow the table, no dip toward zero',
      invalid.length?'wrong frames '+invalid.slice(0,8).join(', '):'largest endpoint error '+maxError.toFixed(2)+' output px');
  }
}
