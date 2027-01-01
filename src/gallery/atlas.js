import {moreProject,expand} from './more.js';
import {prepare,frame} from '../motion/frame.js';
import {paint} from '../motion/canvas.js';
import {spin} from '../atlas/spin.js';

const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const earth=EARTH;

export async function mountAtlas(section,path,isNight){
  const key=section.dataset.key;
  let night=isNight();
  const get=s=>section.querySelector(s);
  const packed=get('script').textContent;
  const project=moreProject(key,await expand(packed,key==='storms'),night);
  if(['globe','locator'].includes(project.options.kind)) project.features=earth;
  const plan=prepare(project);
  const end=plan.data.years.length-1;
  const canvas=get('canvas'),bar=get('input'),play=get('button');
  let position=1,request,visible=false,rotation,turning,started=false;
  const colours={};
  function draw(t){
    position=t;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=Math.min(devicePixelRatio,2);
    if(w<1||h<1) return;
    if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
      canvas.width=Math.round(w*scale);
      canvas.height=Math.round(h*scale);
    }
    const state={story:true,still:true,night:night||key==='storms',time:t*end,
      grow:end?1:t,colours,rotation,turning,playing:!!request};
    const f=frame(plan,w,h,state);
    paint(canvas.getContext('2d'),f,scale);
    bar.value=Math.round(t*1000);
    bar.style.setProperty('--progress',t*100+'%');
    const label=end?f.when:Math.round(t*100)+'%';
    get('output').textContent=label;
    bar.setAttribute('aria-valuetext',label);
    play.textContent=request?'Pause':t===1?'Replay':'Play';
  }
  function stop(){
    cancelAnimationFrame(request);
    request=0;
  }
  function start(){
    if(reduce.matches) return draw(1);
    const from=position===1?0:position;
    const now=performance.now();
    function step(time){
      const t=Math.min(1,from+Math.max(0,time-now)/(end?8200:key==='seats'?3600:1850));
      request=t<1?requestAnimationFrame(step):0;
      if(key!=='storms'||Math.floor(t*end)!==Math.floor(position*end)||t===1) draw(t);
    }
    request=requestAnimationFrame(step);
  }
  if(key==='storms'){
    canvas.tabIndex=0;
    const motion=spin(canvas,plan.atlas.home,(r,m)=>{
      rotation=r;
      turning=m;
      stop();
      draw(position);
    });
    canvas.onkeydown=motion.key;
  }
  play.onclick=()=>{
    if(!request) start();
    else{
      stop();
      draw(end?Math.round(position*end)/end:position);
    }
  };
  bar.oninput=()=>{
    stop();
    draw(+bar.value/1000);
  };
  bar.onchange=()=>draw(end?Math.round(position*end)/end:position);
  function refresh(){
    night=isNight();
    const css=getComputedStyle(section);
    for(const name of ['page','ink','quiet','hair','blue']) colours[name]=css.getPropertyValue('--'+name).trim();
    get('.use').href=path+'#more='+key+','+(night?'night':'paper')+','+packed;
    if(reduce.matches) stop();
    draw(reduce.matches?1:position);
  }

  refresh();
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>.55;
    if(visible&&!started){
      started=true;
      start();
    }else if(!visible&&request){
      stop();
      draw(1);
    }
  },{threshold:[0,.55]}).observe(section);
  section.classList.add('mounted');
  return refresh;
}
