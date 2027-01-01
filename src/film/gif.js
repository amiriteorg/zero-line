import {paint} from '../motion/canvas.js';
import {fps} from './sequence.js';

const limit=8e6;
const levels=[0,51,102,153,204,255];
const palette=levels.flatMap(r=>levels.flatMap(g=>levels.flatMap(b=>[r,g,b])));
for(let i=0;i<40;i++) palette.push(...Array(3).fill(Math.round(i*255/39)));

function index(r,g,b){
  const min=Math.min(r,g,b);
  if(Math.max(r,g,b)-min<14) return 216+Math.round((r+g+b)*13/255);
  return Math.round(r/51)*36+Math.round(g/51)*6+Math.round(b/51);
}

export function writer(w,h){
  const bytes=new Uint8Array(limit);
  let length=0;
  function put(...values){
    if(length+values.length>limit) throw Error('More than 8 MB. Try a shorter story.');
    bytes.set(values,length);
    length+=values.length;
  }
  const word=n=>put(n&255,n>>8);
  const text=s=>put(...new TextEncoder().encode(s));
  text('GIF89a');
  word(w);
  word(h);
  put(247,0,0,...palette,33,255,11);
  text('NETSCAPE2.0');
  put(3,1,0,0,0);
  function add(data,delay){
    put(33,249,4,4);
    word(delay);
    put(0,0,44,0,0,0,0);
    word(w);
    word(h);
    put(0,8);
    const dict=new Map();
    const block=[];
    let next=258,size=9,bits=0,n=0;
    function flush(){
      if(block.length) put(block.length,...block);
      block.length=0;
    }
    function code(value){
      bits|=value<<n;
      n+=size;
      while(n>=8){
        block.push(bits&255);
        if(block.length===255) flush();
        bits>>>=8;
        n-=8;
      }
      // A decoder adds a phrase after reading the next code.
      if(next===1<<size&&size<12) size++;
    }
    code(256);
    let prefix=index(data[0],data[1],data[2]);
    for(let i=4;i<data.length;i+=4){
      const k=index(data[i],data[i+1],data[i+2]);
      const key=prefix*256+k;
      const match=dict.get(key);
      if(match!==undefined) prefix=match;
      else{
        code(prefix);
        if(next<4096) dict.set(key,next++);
        else{
          code(256);
          dict.clear();
          size=9;
          next=258;
        }
        prefix=k;
      }
    }
    code(prefix);
    code(257);
    if(n) block.push(bits&255);
    flush();
    put(0);
  }
  return {add,finish(){
    put(59);
    return bytes.slice(0,length);
  }};
}

export function gifSize({width,height,frames}){
  const scale=Math.min(1,480/Math.max(width,height));
  return {width:Math.round(width*scale),height:Math.round(height*scale),count:Math.min(150,Math.ceil(frames*10/fps))};
}
export async function makeGIF(film,signal,progress){
  const {width,height,count}=gifSize(film);
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const gif=writer(width,height);
  const clock=i=>Math.round(i*film.frames*100/(count*fps));
  for(let i=0;i<count;i++){
    signal.throwIfAborted();
    const frame=film.picture(Math.round(i*(film.frames-1)/(count-1)));
    paint(ctx,frame,width/frame.w);
    gif.add(ctx.getImageData(0,0,width,height).data,clock(i+1)-clock(i));
    progress(i+1,count);
    if(i%4===0) await new Promise(resolve=>setTimeout(resolve,0));
  }
  return gif.finish();
}
