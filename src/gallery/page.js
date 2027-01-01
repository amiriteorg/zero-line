import {mountAtlas} from './atlas.js';
import {gallerySteps} from './project.js';
import {journey} from '../story/travel.js';
import {paint} from '../motion/canvas.js';
import {prepare,frame} from '../motion/frame.js';
import {selectPoint} from '../motion/scene.js';
import {clamp} from '../motion/data.js';

const dark=matchMedia('(prefers-color-scheme: dark)');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let night=dark.matches;
const theme=document.querySelector('#theme');
const path=location.protocol==='file:'&&location.pathname.endsWith('/examples/gallery.html')?'../dist/index.html':'index.html';
document.querySelector('#editor').href=path;
const collection=COLLECTION;
function exhibit(section,entry){
  const find=s=>section.querySelector(s);
  const title=find('h2');
  const subtitle=find('.subtitle');
  const chapter=find('.kind');
  const canvas=find('canvas');
  const plot=find('.plot');
  const button=find('.play');
  const slider=find('input');
  const stamp=find('output');
  const plans=gallerySteps(entry,night).map(project=>{
    if(project.options.kind==='places') project.features=WORLD;
    return prepare(project);
  });
  const story=plans.length===2;
  const years=plans[0].data.years;
  const end=years.length-1;
  let tween,w,h,cache,initial,stop,opening,selected;
  let colours,reverse;
  let position=story?0:1;
  let manual=false;
  let seen=false;
  let current=-1;
  function words(i){
    const step=entry.steps[i];
    title.textContent=step.title;
    canvas.setAttribute('aria-label',step.title+'. '+step.subtitle);
    subtitle.textContent=step.subtitle;
    chapter.textContent=section.dataset.names.split('|')[i];
    find('.use').href=path+'#example='+[entry.id,i,reverse?'night':'paper'].join(',');
    if(selected!==undefined) find('.use').href+='&focus='+selected;
    current=i;
  }
  function picture(i,t=1){
    const state={story:true,dense:true,night:reverse,colours,still:true,time:story?undefined:t*end};
    if(entry.id==='life'&&selected!==undefined) state.focus=selected;
    if(!story&&!end) state.grow=t;
    return frame(plans[i],w,h,state);
  }
  function resize(){
    const style=getComputedStyle(section);
    reverse=style.getPropertyValue('--dark').trim()==='1';
    colours={};
    for(const key of ['page','ink','quiet','hair','blue','Solar']){
      colours[key]=style.getPropertyValue('--'+key.toLowerCase()).trim();
    }
    if(story){
      // A caption change must not move the canvas or change the scroll distance.
      const copy=find('.words');
      copy.style.minHeight='';
      words(0);
      const first=copy.offsetHeight;
      words(1);
      copy.style.minHeight=Math.max(first,copy.offsetHeight)+'px';
    }
    plot.style.height='';
    w=plot.clientWidth;
    h=plot.clientHeight;
    cache=plans.map((p,i)=>picture(i));
    if(cache.some(f=>f.h>h)){
      h=Math.max(...cache.map(f=>f.h));
      cache=plans.map((p,i)=>picture(i));
    }
    plot.style.height=h+'px';
    const scale=Math.min(2,devicePixelRatio);
    canvas.width=Math.round(w*scale);
    canvas.height=Math.round(h*scale);
    canvas.style.height=h+'px';
    if(story) tween=journey(...cache);
    words(position<.5||!story?0:1);
    draw(position);
  }
  function draw(t){
    if(opening&&t!==0){
      cancelAnimationFrame(opening);
      opening=0;
    }
    if(reduce.matches&&story) t=Math.round(t);
    const i=Number(story&&t>=.5);
    if(i!==current) words(i);
    position=t;
    const view=story?tween(t):t===1?cache[0]:picture(0,t);
    paint(canvas.getContext('2d'),view,canvas.width/w);
    slider.value=Math.round(t*1000);
    slider.style.setProperty('--progress',t*100+'%');
    const caption=story?(i+1)+' / 2':end?years[Math.round(t*end)]:Math.round(t*100)+'%';
    stamp.textContent=story||!end||Number.isInteger(t*end)?caption:years[Math.floor(t*end)]+'–'+years[Math.ceil(t*end)];
    slider.setAttribute('aria-valuetext',stamp.textContent);
    button.textContent=stop?'Pause':story?(i?'Back':'Next'):'Replay';
    find('.words').style.opacity=story?clamp(Math.abs(t-.5)*4):1;
  }
  function pause(){
    cancelAnimationFrame(opening);
    cancelAnimationFrame(stop);
    stop=0;
  }
  function play(){
    const to=story&&position>=.5?0:1;
    const start=position===to?0:position;
    const duration=story?800:end?Math.min(8500,Math.max(3000,end*100)):1100;
    initial=performance.now();
    function step(now){
      const progress=clamp((now-initial)/duration);
      stop=progress<1?requestAnimationFrame(step):0;
      draw(start+(to-start)*progress);
    }
    if(reduce.matches) draw(to);
    else stop=requestAnimationFrame(step);
  }
  slider.oninput=()=>{
    manual=true;
    pause();
    draw(+slider.value/1000);
  };
  slider.onchange=()=>{
    if(!story&&end) draw(Math.round(position*end)/end);
  };
  button.onclick=()=>{
    manual=true;
    if(stop){
      pause();
      draw(!story&&end?Math.round(position*end)/end:position);
    }else play();
  };
  function follow(index){
    pause();
    selected=index;
    resize();
    const name=plans[0].data.series[index].name;
    canvas.setAttribute('aria-label',entry.steps[0].title+'. Following '+name+'.');
  }
  if(entry.id==='life'){
    canvas.tabIndex=0;
    canvas.style.cursor='pointer';
    canvas.onclick=e=>{
      if(position!==0) return;
      const rect=canvas.getBoundingClientRect();
      const p=selectPoint(cache[0].targets,e.clientX-rect.left,e.clientY-rect.top,24);
      if(p) follow(p.index);
    };
    canvas.onkeydown=e=>{
      if(position!==0||!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const count=plans[0].data.series.length;
      const next=(selected??plans[0].focus)+(e.key==='ArrowRight'?1:-1);
      follow((next+count)%count);
    };
  }
  function introduce(){
    if(entry.id!=='life'||reduce.matches||position!==0) return;
    const start=performance.now();
    function reveal(now){
      const progress=clamp((now-start)/2700);
      if(progress>=1||position!==0){
        opening=0;
        draw(position);
        return;
      }
      const view=frame(plans[0],w,h,{story:true,still:true,night:reverse,colours,time:progress*end});
      paint(canvas.getContext('2d'),view,canvas.width/w);
      opening=requestAnimationFrame(reveal);
    }
    opening=requestAnimationFrame(reveal);
  }
  function scroll(){
    const box=section.getBoundingClientRect();
    const visible=box.bottom>0&&box.top<innerHeight;
    if(!visible){
      if(stop){
        pause();
        draw(story?Math.round(position):1);
      }
      manual=false;
      return;
    }
    if(!seen&&entry.id==='life'&&box.top<=innerHeight*.15){
      seen=true;
      introduce();
    }
    if(story&&!manual){
      const runway=box.height-find('.stage').offsetHeight;
      if(runway<8) return;
      const t=clamp(((document.querySelector('nav').offsetHeight-box.top)/runway-.15)/.7);
      if(t!==position) draw(t);
    }else if(!story&&!seen&&box.top<innerHeight*.43){
      seen=true;
      if(!manual&&!reduce.matches) play();
    }
  }
  return {resize,scroll,introduce,reduce(){
    pause();
    draw(story?Math.round(position):1);
  }};
}

// Leave each static SVG in place until the interactive version is ready.
const sections=document.querySelectorAll('section[data-names]');
const maps=[];
const exhibits=[];
function mount(i){
  const section=sections[i];
  const chart=exhibit(section,collection[i]);
  section.classList.add('mounted');
  exhibits.push(chart);
  chart.resize();
  chart.scroll();

}
const nav=document.querySelector('nav');
let paper;
function matchPaper(refresh=false){
  const edge=nav.getBoundingClientRect().bottom;
  const section=document.elementFromPoint(innerWidth/2,edge+1)?.closest('section');
  if(!section||section===paper&&!refresh) return;
  paper=section;
  const style=getComputedStyle(section);
  for(const name of ['--page','--ink','--quiet','--blue','--hair']){
    nav.style.setProperty(name,style.getPropertyValue(name));
  }
}
function resize(){
  document.documentElement.dataset.night=night;
  theme.textContent=night?'Paper':'Night';
  for(const item of exhibits) item.resize();
  for(const refresh of maps) refresh();
  matchPaper(true);
}
let pending;
function scroll(){
  pending=0;
  matchPaper();
  for(const item of exhibits) item.scroll();
}
theme.onclick=()=>{
  night=!night;
  resize();
};
dark.onchange=()=>{
  night=dark.matches;
  resize();
};
reduce.onchange=()=>{
  exhibits.forEach(item=>item.reduce());
  resize();
};
addEventListener('resize',resize);
addEventListener('scroll',()=>{
  if(!pending) pending=requestAnimationFrame(scroll);
},{passive:true});
document.documentElement.classList.add('live');
resize();
async function open(){
  await document.fonts.ready;
  for(const section of document.querySelectorAll('.atlas')){
    maps.push(await mountAtlas(section,path,()=>night));
    if(section.id==='storms') document.documentElement.dataset.first=performance.now();
    await new Promise(resolve=>requestAnimationFrame(resolve));
  }
  for(let i=0;i<sections.length;i++) mount(i);
  // Mounting replaces the stills and changes the heights above a deep link.
  const target=document.getElementById(location.hash.slice(1));
  if(target?.matches('section')) target.scrollIntoView();
  matchPaper();
  document.documentElement.dataset.ready='true';
}
open();
