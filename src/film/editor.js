import {makeGIF} from './gif.js';
import {storyData} from '../story/publish.js';
import {vector} from '../motion/svg.js';
import {pdf} from '../pictures.js';
import {fps,sequence} from './sequence.js';
import {draw,formats,encode} from './encode.js';

const $=selector=>document.querySelector(selector);
const unavailable='This browser can’t make a film at this size. Choose a frame and save a picture instead.';

export function filmEditor({project,save,desk}){
  const dialog=$('#film');
  const canvas=$('#film-preview');
  const size=$('#film-size');
  const slider=$('#film-frame');
  const gif=$('#gif');
  const make=$('#film-make');
  const file=$('#film-file');
  const status=$('#film-status');
  const close=$('#film-close');
  const length=$('#film-length');
  const stills=$('#film-stills');
  let film,options,job,picture;
  function show(){
    picture=draw(canvas,film,+slider.value);
    canvas.setAttribute('aria-label',[picture.title,picture.when].filter(Boolean).join(' · '));
    $('#film-position').textContent='Frame '+(+slider.value+1)+' of '+film.frames;
    slider.setAttribute('aria-valuetext',$('#film-position').textContent);
  }
  async function setup(){
    job?.abort();
    const current=job=new AbortController();
    file.hidden=make.hidden=stills.hidden=canvas.hidden=true;
    file.onclick=null;
    length.textContent='';
    status.textContent='Checking video support…';
    try{
      const [width,height]=size.value.split('x').map(Number);
      const charts=storyData(project());
      film=sequence(charts,width,height);
      canvas.width=width;
      canvas.height=height;
      slider.max=film.frames-1;
      slider.value=0;
      const label=charts.length>1?charts.length+' steps':'One chart';
      length.textContent=label+' · '+film.frames/fps+' seconds · '+fps+' fps';
      await document.fonts.ready;
      if(current.signal.aborted) return;
      show();
      stills.hidden=canvas.hidden=false;
      const choices=await formats(film);
      if(current.signal.aborted) return;
      options=choices;
      make.hidden=!options.length;
      status.textContent=options.length?options[0].name+' · Made on this device.':unavailable;
    }catch(error){
      status.textContent=error.message;
    }
  }
  $('#save-film').onclick=()=>{
    desk.close();
    dialog.showModal();
    setup();
  };
  size.onchange=setup;
  slider.oninput=show;
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>{
    job?.abort();
    file.onclick=null;
    film=picture=null;
    canvas.width=0;
    $('#quick-export').focus();
  };
  gif.onclick=async()=>{
    const {signal}=job;
    size.disabled=make.disabled=gif.disabled=true;
    close.textContent='Cancel';
    try{
      const data=await makeGIF(film,signal,(i,n)=>status.textContent='GIF · '+i+' of '+n+' frames');
      if(!signal.aborted){
        save('zero-line.gif',data,'image/gif');
        status.textContent='GIF · '+(data.length/1e6).toFixed(2)+' MB';
      }
    }catch(error){
      if(!signal.aborted) status.textContent=error.message;
    }finally{
      size.disabled=make.disabled=gif.disabled=false;
      close.textContent='Close';
    }
  };
  make.onclick=async()=>{
    const {signal}=job;
    size.disabled=make.disabled=gif.disabled=true;
    close.textContent='Cancel';
    try{
      for(const option of options){
        const report=n=>status.textContent=option.name+' · '+n+' of '+film.frames+' frames';
        report(0);
        try{
          const movie=await encode(film,option,signal,report);
          if(signal.aborted) return;
          status.textContent='Ready · '+(movie.size/1e6).toFixed(1)+' MB';
          make.hidden=true;
          file.hidden=false;
          file.textContent='Download '+option.name;
          file.onclick=()=>save('zero-line.'+option.name.toLowerCase(),movie,movie.type);
          file.focus();
          return;
        }catch{
          if(signal.aborted) return;
        }
      }
      status.textContent=unavailable;
    }finally{
      size.disabled=make.disabled=gif.disabled=false;
      close.textContent='Close';
    }
  };
  $('#film-png').onclick=()=>canvas.toBlob(blob=>{
    if(blob) save('frame.png',blob,'image/png');
    else status.textContent='Could not save this picture.';
  });
  const svg=()=>vector(picture,MOTION_FONTS);
  $('#film-svg').onclick=()=>save('frame.svg',svg(),'image/svg+xml');
  $('#film-pdf').onclick=()=>{
    try{
      save('frame.pdf',pdf(svg(),true),'application/pdf');
    }catch(error){
      status.textContent=error.message;
    }
  };
}
