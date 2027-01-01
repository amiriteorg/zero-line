import {inspector} from './inspect.js';
import {spin} from '../atlas/spin.js';
import {clamp,mix} from './data.js';
import {frame} from './frame.js';
import {spring,selectPoint} from './scene.js';
import {dimensions} from './layout.js';
import {paint} from './canvas.js';

function control(area,id,action){
  const range=id==='year';
  const el=document.createElement(range?'input':'button');
  if(range){
    el.type='range';
    el.min=0;
    el.step='any';
    el.oninput=()=>action('seek',+el.value);
    el.onchange=()=>action('settle');
    el.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)) return;
      e.preventDefault();
      const direction=['ArrowLeft','ArrowDown'].includes(e.key)?-1:1;
      action(id,Math.round(+el.value)+direction);
    };
  }else{
    el.type='button';
    el.onclick=()=>action(id);
  }
  el.dataset.motion=id;
  area.append(el);
  return el;
}

// A native overlay shares its bounds with the marks. The canvas stays
// keyboard accessible even when used outside the editor.
export function player(area,plan,night=true,previous){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=document.createElement('canvas');
  const status=document.createElement('span');
  status.setAttribute('role','status');
  canvas.tabIndex=0;
  canvas.setAttribute('role','group');
  area.classList.add('moving');
  area.replaceChildren(canvas,status);
  const info=inspector(area,canvas,status);
  const tiles=[canvas];
  // Limit each backing store independently of the height of the article.
  function paintChart(){
    const limit=Math.max(1,Math.floor(Math.min(8192/scale,12000000/(w*scale*scale))));
    const count=Math.ceil(current.h/limit);
    while(tiles.length>count) tiles.pop().remove();
    for(let i=0;i<count;i++){
      if(!tiles[i]){
        const tile=document.createElement('canvas');
        tile.setAttribute('aria-hidden','true');
        tiles.at(-1).after(tile);
        tiles.push(tile);
      }
      const tile=tiles[i];
      const height=Math.min(limit,current.h-i*limit);
      if(tile.width!==Math.round(w*scale)) tile.width=Math.round(w*scale);
      if(tile.height!==Math.round(height*scale)) tile.height=Math.round(height*scale);
      tile.style.height=height+'px';
      paint(tile.getContext('2d'),current,scale,i*limit);
    }
  }
  const end=plan.data.years.length-1;
  const elements=new Map();
  const switching=previous&&previous.data.kind!==plan.data.kind;
  const prior=switching?previous:null;
  // A new table may reuse the selected chart type but has its own dates.
  const sameData=previous?.plan.project.table===plan.project.table;
  const same=sameData&&!switching;
  const country=k=>['climb','zero','lines','area','small','bars','grouped','arrows','dots','vertical','scatter','table','map'].includes(k);
  const carry=prior&&sameData&&country(prior.data.kind)&&country(plan.data.kind);
  const name=prior?.data.series[prior.focus]?.name;
  const shared=carry&&plan.data.series.findIndex(s=>s.name===name);
  const from=carry&&shared>=0&&prior.targets.find(t=>t.index===prior.focus&&t.time==null);
  const delay=from ? .69 : prior ? .42 : 0;
  const state={night,phase:0,mode:0,playing:false,grow:motion.matches||same?1:0,time:end};
  const moment=plan.project.moment;
  if(moment&&plan.data.years.includes(moment.year)){
    state.time=plan.data.years.indexOf(moment.year);
    state.mode=moment.mode;
  }
  if(sameData) state.time=Math.min(end,Math.round(previous.time));
  if(same){
    state.phase=previous.state.phase;
    state.mode=Math.round(previous.state.mode);
  }
  if(carry||previous?.state.focus!=null){
    const name=previous.data.series[previous.focus]?.name;
    const index=plan.data.series.findIndex(s=>s.name===name);
    if(index>=0) state.focus=index;
  }
  const description=plan.project.options.description||plan.project.title;
  canvas.setAttribute('aria-label',description+'. Up and down select a name. Left and right change the year. Space plays or pauses.');
  let current,w,h,scale,request,visible=false,disposed=false;
  let ready=false;
  let introStart,last,transition,settling,previewTime;
  function endPreview(){
    if(previewTime!=null) state.time=previewTime;
    previewTime=undefined;
  }
  function settle(){
    state.playing=false;
    const to=Math.round(state.time);
    settling=null;
    if(motion.matches||state.time===to) state.time=to;
    else settling={from:state.time,to,start:performance.now()};
  }
  function draw(){
    const elapsed=last==null||introStart==null?0:(last-introStart)/1000;
    const leaving=prior&&!motion.matches&&elapsed<.42&&state.grow<1;
    if(leaving){
      const shrink=prior.grow*spring(1-elapsed/.42);
      current=frame(prior.plan,w,h,{...prior.state,grow:shrink,playing:false,carry});
      if(from&&!['climb','zero'].includes(prior.data.kind)){
        current.dot(from.x*w/prior.w,mix(current.bottom,from.y*h/prior.h,shrink),4,current.c.blue);
      }
    }else{
      const crossing=from&&state.grow<1&&elapsed<delay;
      const origin=crossing?{x:from.x*w/prior.w,progress:spring((elapsed-.42)/.27)}:null;
      current=frame(plan,w,h,{...state,carry,origin});
      if(from&&!crossing&&state.grow<1&&!['climb','zero'].includes(plan.data.kind)){
        const target=current.targets.find(t=>t.index===shared&&t.time==null);
        if(target) current.dot(target.x,mix(current.bottom,target.y,state.grow),4,current.c.blue,1-state.grow);
      }
    }
    paintChart();
    info.anchors(current);
    if(leaving) return;
    for(const bounds of current.controls){
      const {id,x,y,width,height,label}=bounds;
      if(!elements.has(id)) elements.set(id,control(area,id,action));
      const el=elements.get(id);
      const rect=[x,y,width,height].join();
      if(el.dataset.bounds!==rect){
        el.dataset.bounds=rect;
        Object.assign(el.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
      }
      if(el.getAttribute('aria-label')!==label) el.setAttribute('aria-label',label);
      if(id==='year'){
        el.max=end;
        el.value=state.time;
        el.setAttribute('aria-valuetext',(current.when??'View '+(Math.round(state.time)+1))+(current.between?' interpolated':''));
      }else if(id.startsWith('mode')) el.setAttribute('aria-pressed',String(+id.at(-1)===Math.round(state.mode)));
    }
  }
  function schedule(){
    if(!request&&visible&&ready&&!disposed) request=requestAnimationFrame(step);
  }
  function step(now){
    request=0;
    introStart??=now;
    const dt=Math.max(0,now-(last??now))/1000;
    last=now;
    if(state.grow<1){
      state.grow=motion.matches?1:spring(((now-introStart)/1000-delay)/1.05);
    }
    if(transition){
      const progress=motion.matches?1:spring((now-transition.start)/650);
      state.mode=mix(transition.from,transition.to,progress);
      if(progress===1) transition=null;
    }
    if(settling){
      const progress=spring((now-settling.start)/320);
      state.time=mix(settling.from,settling.to,progress);
      if(progress===1) settling=null;
    }
    if(state.playing){
      state.phase+=dt*.32;
      if(end){
        state.time=Math.min(end,state.time+dt*(plan.atlas?.stops ? .38 :Math.max(1,end/11)));
        if(state.time===end) state.playing=false;
      }
    }
    draw();
    if(state.grow<1||state.playing||transition||settling) schedule();
  }
  function action(id,value){
    info.hide();
    previewTime=undefined;
    state.grow=1;
    if(id==='settle') settle();
    else if(id==='year'||id==='seek'){
      settling=null;
      state.playing=false;
      if(plan.atlas?.stops) state.rotation=undefined;
      state.time=clamp(value,0,end);
    }else if(id==='play'){
      settling=null;
      if(state.playing) settle();
      else state.playing=true;
      if(state.playing&&plan.atlas?.stops) state.rotation=undefined;
      if(state.playing&&state.time===end) state.time=0;
      last=performance.now();
    }else if(id==='previous'||id==='next'){
      state.page=((state.page||0)+(id==='next'?1:-1)+current.pages)%current.pages;
      state.focus=undefined;
    }else{
      transition={from:state.mode,to:+id.at(-1),start:performance.now()};
    }
    draw();
    schedule();
  }
  function select(index,point){
    state.focus=index;
    draw();
    const hit=current.targets.find(t=>t.index===index&&t.time==null&&(state.row==null||t.row===state.row));
    if(hit){
      const series=plan.data.series[index];
      const unit=plan.data.kind==='lights'?'%':series?.unit??plan.data.unit;
      const amount=typeof hit.value==='string'?hit.value:current.format(hit.value,unit,series?.digits);
      status.textContent=hit.name+' '+amount;
    }
    else status.textContent='';
    info.show(current,point||hit);
  }
  function point(event){
    if(state.grow<1) return;
    const box=canvas.getBoundingClientRect();
    const x=(event.clientX-box.left)*w/box.width;
    const y=(event.clientY-box.top)*w/box.width;
    const hit=selectPoint(current.targets,x,y);
    if(hit?.time!=null&&!state.playing&&!settling){
      if(event.pointerType==='mouse') previewTime??=state.time;
      state.time=hit.time;
    }else endPreview();
    const changed=hit?.row!==state.row;
    state.row=hit?.row;
    if(changed||hit?.index!==state.focus||current.time!==state.time) select(hit?.index,hit);
    else info.show(current,hit);
  }
  const globe=plan.data.kind==='globe'&&spin(canvas,plan.atlas.home,(rotation,turning)=>{
    if(turning) info.hide();
    if(plan.atlas?.stops) state.playing=false;
    Object.assign(state,{rotation,turning,grow:1});
    draw();
  });
  if(globe) canvas.setAttribute('aria-label',description+'. Arrow keys turn. Space stops. Home resets. Shift and arrows explore places.');
  function observePointer(e){
    if(globe?.active&&e.type!=='pointerdown') return;
    if(e.target.tagName==='CANVAS') point(e);
  }
  area.addEventListener('pointermove',observePointer);
  area.addEventListener('pointerdown',observePointer);
  function leave(e){
    if(e.pointerType==='mouse'&&state.focus!=null){
      endPreview();
      select(undefined);
    }
  };
  area.addEventListener('pointerleave',leave);
  canvas.onkeydown=e=>{
    if(globe&&globe.key(e)){
      if(e.key==='Escape') select(undefined);
      return;
    }
    const key=e.key;
    if(key===' '||key==='Enter') action('play');
    else if(key==='ArrowLeft'||key==='ArrowRight'){
      action('year',key==='ArrowLeft'?Math.ceil(state.time)-1:Math.floor(state.time)+1);
    }else if(key==='ArrowDown'||key==='ArrowUp'){
      const ids=[...new Set(current.targets.map(t=>t.index))].sort((a,b)=>a-b);
      const i=ids.indexOf(state.focus);
      const index=ids[(i+(key==='ArrowUp'?(i<0?0:-1):1)+ids.length)%ids.length];
      state.row=current.targets.find(t=>t.index===index&&t.row!=null)?.row;
      select(index);
    }else if(key==='Escape'){
      endPreview();
      select(undefined);
    }
    else return;
    e.preventDefault();
  };
  const height=()=>area.hasAttribute('data-full')?Math.max(320,area.clientHeight):dimensions(w);
  function resize(){
    w=Math.max(280,area.clientWidth);
    h=height();
    scale=Math.min(3,window.devicePixelRatio||1);
    canvas.width=Math.round(w*scale);
    canvas.height=Math.round(h*scale);
    canvas.style.height=h+'px';
    draw();
  }
  function reduce(){
    if(motion.matches){
      state.grow=1;
      settle();
      if(transition) state.mode=transition.to;
      transition=null;
      draw();
    }
  }
  // Updating the canvas height from a ResizeObserver callback would
  // immediately resize the element being observed, especially in WebKit.
  let pendingSize;
  const size=new ResizeObserver(()=>{
    if(area.clientWidth===w&&height()===h||pendingSize) return;
    pendingSize=requestAnimationFrame(()=>{
      pendingSize=0;
      resize();
    });
  });
  size.observe(area);
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    last=undefined;
    if(visible) schedule();
  });
  observer.observe(canvas);
  motion.addEventListener('change',reduce);
  resize();
  Promise.all(['500 14px "Host Grotesk"','500 14px "Geist Mono"'].map(s=>document.fonts.load(s))).then(()=>{
    if(disposed) return;
    ready=true;
    draw();
    schedule();
  });
  return {
    plan,
    get current(){return current;},
    still(){
      return frame(plan,w,h,{...state,time:Math.round(state.time),grow:1,playing:false,still:true});
    },
    destroy(){
      if(globe) globe.destroy();
      info.destroy();
      disposed=true;
      cancelAnimationFrame(request);
      cancelAnimationFrame(pendingSize);
      size.disconnect();
      observer.disconnect();
      motion.removeEventListener('change',reduce);
      area.removeEventListener('pointermove',observePointer);
      area.removeEventListener('pointerdown',observePointer);
      area.removeEventListener('pointerleave',leave);
      area.classList.remove('moving');
      area.replaceChildren();
    }
  };
}
