import {player} from '../../src/motion/player.js';
import {inspect,timings} from './motion-checks.js';
import {prepare,frame} from '../../src/motion/frame.js';
import {paint} from '../../src/motion/canvas.js';
import {vector} from '../../src/motion/svg.js';
import {spring} from '../../src/motion/scene.js';

const plans=window.projects.map(prepare);
const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d');
const view={};
function show(index,w,h,night,time,mode=0,grow=1,phase=.5,focus,playing=false){
  if(canvas.width!==w||canvas.height!==h){
    canvas.width=w;
    canvas.height=h;
  }
  const plan=plans[index];
  const state={time:time*(plan.data.years.length-1),night,mode,grow,phase,focus,playing};
  const scene=frame(plan,w,h,state);
  if(canvas.height!==scene.h) canvas.height=scene.h;
  paint(ctx,scene);
  view.scene=scene;
}
function reel(seconds,w,h,night){
  const index=Math.min(4,Math.floor(seconds/6));
  const elapsed=seconds-index*6;
  const grow=spring(Math.min(elapsed/1.05,(6-elapsed)/.55));
  const progress=spring(Math.min(elapsed*1.35,1))*Math.min(1,Math.max(0,(elapsed-.65)/3.8));
  const mode=index===2?spring((elapsed-3.3)/.86)+spring((elapsed-4.45)/.85):0;
  let focus;
  if(index===4&&elapsed>2.6&&elapsed<5.4){
    const {series,destinations,links}=plans[4].data;
    const link=links.findIndex(({from,to})=>elapsed<4?to===3&&from===0:to===7&&from===2);
    focus=series.length+destinations.length+link;
  }
  show(index,w,h,night,progress,mode,grow,elapsed*.36,focus,elapsed>.6&&(index===4||elapsed<4.45));
}
window.stage={show,view,reel,inspect,timings,svg:()=>vector(view.scene),encode:()=>canvas.toDataURL('image/png').split(',')[1]};
// The review gallery links to the same reader at each of its two sizes.
const query=new URLSearchParams(location.search);
if(query.has('chart')){
  const plan=plans[Number(query.get('chart'))];
  const area=document.createElement('main');
  const night=query.get('theme')==='night';
  document.title=plan.project.title;
  document.body.style.background=night?'#0b0b0d':'#fbf9f4';
  area.style.maxWidth=query.get('width')==='390'?'390px':'1280px';
  area.style.margin='auto';
  canvas.replaceWith(area);
  player(area,plan,night);
}
Promise.all(['500 14px "Host Grotesk"','500 14px "Geist Mono"'].map(font=>document.fonts.load(font))).then(()=>window.ready=true);
