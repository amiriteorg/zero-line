import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {passage,printSize,startTime} from './film-motion.mjs';
import {parsePDF} from '../lib/pdfparse.mjs';
import {tags} from './tools.mjs';
import {stories,source} from './story-examples.mjs';

function ffmpeg(filename,...args){
  return execFileSync('ffmpeg',['-v','error','-y','-threads','2','-i',filename,'-filter_threads','1',...args],{maxBuffer:40000000});
}
const select=indices=>'select='+indices.map(i=>'eq(n\\,'+i+')').join('+');
const rgb=['-pix_fmt','rgb24','-f','rawvideo','-'];

function actualChange(a,b){
  let changed=0;
  for(let i=0;i<a.length;i+=3) if(Math.abs(a[i]-b[i])>50) changed++;
  return changed>1000;
}

function difference(actual,filename){
  const image=ffmpeg(filename,...rgb);
  if(actual.length!==image.length) return Infinity;
  let error=0;
  for(let i=0;i<image.length;i++) error+=Math.abs(actual[i]-image[i]);
  return error/image.length;
}

// Calibrate pixels with the labels of the exported scale. Locate the bar's
// tip or the centre of the blue end dot in the decoded video, never in the SVG.
function readValue(pixels,w,h,svg,bar){
  const scale=w/+tags(svg,'svg')[0].width;
  const ticks=tags(svg,'text','axis').sort((a,b)=>a.text-b.text);
  const position=t=>scale*(bar?t.x:t.y);
  const zero=position(ticks[0]);
  const unit=(position(ticks.at(-1))-zero)/+ticks.at(-1).text;
  function blue(x,y){
    const i=3*(y*w+x);
    return pixels[i+2]-pixels[i]>88;
  }
  if(bar){
    const row=tags(svg,'text','name').find(t=>t.text===bar);
    const y=Math.round(scale*row.y);
    let x=Math.round(zero)+5;
    if(!blue(x,y)) return NaN;
    while(x<w&&blue(x,y)) x++;
    return (x-zero)/unit;
  }
  const years=tags(svg,'text','tick');
  const when=+tags(svg,'text','year')[0].text;
  const start=years[0],end=years.at(-1);
  const x=Math.floor(scale*(+start.x+(end.x-start.x)*(when-start.text)/(end.text-start.text)));
  const hits=[];
  for(let y=Math.round(position(ticks.at(-1)));y<zero;y++) if(blue(x,y)) hits.push(y);
  if(hits.length<6) return NaN;
  return ((hits.at(-1)+hits[0]+1)/2-zero)/unit;
}

export function inspect({check,base,movie,w,h,count,table,words,story}){
  const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-threads','2','-count_frames','-select_streams','v:0',
    '-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_read_frames:format=duration:frame=pts_time','-of','json',movie]));
  const [s]=meta.streams;
  check(s.width===w&&s.height===h&&s.codec_name===(movie.endsWith('.mp4')?'h264':'vp8'),'decoded dimensions and codec',w+' × '+h+' '+s.codec_name);
  check(s.avg_frame_rate==='30/1'&&+s.nb_read_frames===count&&+meta.format.duration===count/30&&
    meta.frames.every((f,i)=>Math.abs(+f.pts_time-i/30)<.00051),'frame count, duration and every timestamp',s.nb_read_frames+' frames, '+meta.format.duration+' s');
  const indices=story?[0,555,1109]:[0,75,120,165,299];
  const data=ffmpeg(movie,'-vf',select(indices),'-fps_mode','passthrough',...rgb);
  const bytes=w*h*3;
  check(data.length===bytes*indices.length,'decoded every selected frame');
  const excerpts=story?stories[0].steps:words;
  const values=story?excerpts[0].data:table;
  const rows=values.split('\n').slice(1).map(s=>s.split(',').map(Number));
  for(const [i,n] of indices.entries()){
    const pixels=data.subarray(i*bytes,(i+1)*bytes);
    const name=n===0?'first':n===count-1?'last':'middle';
    const svg=readFileSync(base+'-'+name+'.svg','utf8');
    const text=tags(svg,'text').map(t=>t.text).join(' ');
    const labels=story?[excerpts[i].title,excerpts[i].sentence,source]:words;
    if(n===75||n===165){
      check(actualChange(pixels,data.subarray((i-1)*bytes,i*bytes)), 'moving bar in frame '+n+' differs from the preceding sample');
    }else check(labels.every(s=>text.includes(s))&&!svg.includes('<image'),'vector headline, sentence and source at '+name);
    if(n===0||n===(story?555:120)||n===count-1){
      printSize(check,svg,w>h?844:390);
      const mae=difference(pixels,base+'-'+name+'.png');
      check(mae<4,name+' decoded picture vs saved still, mean error out of 255',mae.toFixed(3));
    }
    const bar=story?i===0?'Wind':null:'North';
    const actual=readValue(pixels,w,h,svg,bar);
    const expected=story?rows.find(row=>row[0]===excerpts[i].year)[i===2?3:1]:
      [rows[0][1],(rows[0][1]+rows[1][1])/2,rows[1][1],(rows[1][1]+rows[2][1])/2,rows[2][1]][i];
    check(Math.abs(actual-expected)<(bar ? .16 : .11),'frame '+n+' · expected '+expected+' from the table',actual.toFixed(3));
  }
  const [page]=parsePDF(readFileSync(base+'-middle.pdf'));
  check(page.texts.length>6&&page.paths.length>2&&Math.abs(page.width/page.height-w/h)<.001,'middle frame PDF contains letters and paths');
  if(story) passage(check,base,movie,w,h);
  else startTime(check,movie,w,readFileSync(base+'-first.svg','utf8'));
  const shots=story?[0,249,375,555,717,837,1109]:indices;
  const bw=w>h?420:story?208:290;
  ffmpeg(movie,'-vf',select(shots)+',scale='+bw+':-2,tile='+shots.length+'x1:padding=3:color=gray','-frames:v','1',base+'-sheet.png');
}
