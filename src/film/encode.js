import {paint} from '../motion/canvas.js';
import {fps} from './sequence.js';
import {mp4} from './mp4.js';
import {videoPixels} from './pixels.js';
import {webm} from './webm.js';

export async function formats({width,height}){
  const result=[];
  if(!globalThis.VideoEncoder||!globalThis.VideoFrame) return result;
  const options={width,height,framerate:fps,bitrate:8000000,latencyMode:'quality'};
  for(const [name,codec,mux] of [['MP4','avc1.420028',mp4],['WebM','vp8',webm]]){
    const config={...options,codec};
    if(name==='MP4') config.avc={format:'avc'};
    try{
      if((await VideoEncoder.isConfigSupported(config)).supported) result.push({name,config,mux});
    }catch{ /* A device may have only the other encoder. */ }
  }
  return result;
}

export function draw(canvas,film,n){
  const f=film.picture(n);
  paint(canvas.getContext('2d'),f,film.width/f.w);
  return f;
}

export async function encode(film,format,signal,progress){
  const canvas=document.createElement('canvas');
  canvas.width=film.width;
  canvas.height=film.height;
  const samples=[];
  let description,failure;
  const convert=format.name==='WebM'?videoPixels(canvas):null;
  const timestamp=i=>Math.round(i*1000000/fps);
  const encoder=new VideoEncoder({
    output(chunk,metadata){
      const bytes=new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      if(metadata?.decoderConfig?.description) description=metadata.decoderConfig.description;
      samples.push({key:chunk.type==='key',bytes,timestamp:chunk.timestamp});
    },
    error(error){failure=error}
  });
  const close=()=>{
    if(encoder.state!=='closed') encoder.close();
  };
  signal.addEventListener('abort',close);
  try{
    encoder.configure(format.config);
    for(let i=0;i<film.frames;i++){
      signal.throwIfAborted();
      if(failure) throw failure;
      draw(canvas,film,i);
      const timing={timestamp:timestamp(i),duration:timestamp(i+1)-timestamp(i)};
      const frame=convert?convert(timing):new VideoFrame(canvas,timing);
      try{
        encoder.encode(frame,{keyFrame:i%fps===0});
      }finally{
        frame.close();
      }
      // Bound the queue and give the browser a chance to deliver Cancel.
      if((i+1)%fps===0){
        await encoder.flush();
        progress(i+1);
      }
    }
    await encoder.flush();
    if(failure) throw failure;
    // WebKit can truncate a microsecond in its round trip through seconds.
    // Identify each frame by its nearest tick. Both muxers use exact indices.
    const wrongOrder=samples.some((s,i)=>Math.round(s.timestamp*fps/1000000)!==i);
    if(samples.length!==film.frames||!samples[0].key||wrongOrder){
      throw Error('The encoder dropped or reordered frames.');
    }
    return format.mux(format.config,samples,description);
  }finally{
    signal.removeEventListener('abort',close);
    close();
    canvas.width=0;
  }
}
