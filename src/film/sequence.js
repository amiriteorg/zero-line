import {prepare,frame} from '../motion/frame.js';
import {clamp} from '../motion/data.js';
import {headline} from '../motion/format.js';
import {scene,wrap} from '../motion/scene.js';
import {transition} from '../story/transition.js';

export const fps=30;

// One second per cut, leaving at least nine seconds of uninterrupted
// reading time. Longer headlines and sentences get three words a second.
function chapter(project){
  const words=[project.title,project.sentence].join(' ').match(/\S+/g)||[];
  const seconds=Math.max(10,1+Math.ceil(words.length/3));
  const plan=prepare(project);
  const years=plan.data.years;
  const chosen=years.indexOf(project.moment?.year);
  return {plan,seconds,time:chosen<0?years.length-1:chosen};
}

function caption(plan,w,h,night,index,count){
  const {project,data}=plan;
  const f=scene(w,h,night);
  const {c}=f;
  const pad=Math.round(w*.05);
  const room=w-2*pad;
  const tall=h>w*1.5;
  const credit=[project.footnote,project.source&&'Source: '+project.source].filter(Boolean).join(' · ');
  const lines=wrap(credit,room,13);
  const bottom=pad+lines.length*17;
  lines.forEach((s,i)=>f.text(s,pad,h-bottom+10+i*17,13,c.quiet,'start',{role:'credit'}));
  let y=pad;
  if(count>1||data.years[0]!=null){
    if(count>1) f.text((index+1)+' / '+count,pad,y+8,15,c.ink,'start',{mono:true});
    const x=pad+(count>1?68:0);
    f.line(x,y+8,w-pad-64,y+8,c.hair,2);
    y+=tall?50:34;
  }
  function block(text,size,role,weight,fill=c.ink){
    const rows=role==='title'?headline(text,room,size):wrap(text,room,size);
    for(const s of rows){
      f.text(s,pad,y+size/2,size,fill,'start',{role,weight});
      y+=Math.ceil(size*(role==='title'?1.1:1.26));
    }
    if(rows.length) y+=tall?17:10;
  }
  block(project.title||data.kind,tall?39:w>700?33:29,'title',650);
  block(project.sentence,tall?22:18,'sentence',500);
  block(project.subtitle,tall?16:14,'subtitle',480,c.quiet);
  return {items:f.items,pad,top:y,bottom};
}

function fit(step,width,height,night,index,count){
  // Use one zoom for the entire step. If a chart needs more room, lay it
  // out again at a wider measure, keeping the aspect ratio and every row.
  const {plan,time}=step;
  for(const zoom of [2,1.8,1.5,1.25,1]){
    const w=width/zoom,h=height/zoom;
    const inset=caption(plan,w,h,night,index,count);
    if(h-inset.top-inset.bottom<225) continue;
    const state={story:true,still:true,night,inset,mode:plan.project.moment?.mode||0};
    const test=frame(plan,w,h,{...state,time});
    if(test.h>h||test.pages>1) continue;
    return {w,h,state};
  }
  throw Error('Step '+(index+1)+' needs more room. Choose a taller frame, shorten the text or use fewer rows.');
}

export function sequence(charts,width,height){
  const night=charts[0].options.night!==false;
  const steps=charts.map(chapter);
  const story=steps.length>1;
  let frames=0;
  for(const [index,step] of steps.entries()){
    Object.assign(step,fit(step,width,height,night,index,steps.length));
    const intervals=step.plan.data.years.length-1;
    step.travel=Math.min(intervals,11)*fps;
    step.start=frames;
    frames+=Math.max(step.seconds*fps,story?0:step.travel+4*fps);
    step.stop=frames;
  }
  function picture(n){
    const step=steps.find(s=>n<s.stop);
    const {plan,w,h,state,start,stop,travel}=step;
    const {inset}=state;
    const years=plan.data.years;
    let time=step.time;
    let strength=1;
    if(story){
      const edge=Math.min(start?n-start:Infinity,stop<frames?stop-n:Infinity);
      strength=clamp(edge/(fps/2));
    }else if(travel){
      time=(years.length-1)*clamp((n-(frames-travel)/2)/travel);
    }else strength=clamp(n/fps);
    const phase=story?0:n/fps*.32;
    const f=frame(plan,w,h,{...state,time,phase,...transition(strength)});
    if(f.h>h||f.pages>1) throw Error('Choose a taller frame or fewer rows.');
    f.title=plan.project.title;
    f.items.push(...inset.items);
    if(f.when!=null){
      const year=f.between?'Interpolated · '+f.when+'–'+years[Math.ceil(time)]:String(f.when);
      const x=w-inset.pad;
      if(f.between) f.rect(x-258,inset.pad-6,259,28,f.c.page);
      f.text(year,x,inset.pad+8,f.between?15:19,f.c.blue,'end',{mono:true,role:'year'});
    }
    if(story&&strength<1/3){
      f.rect(0,0,w,h,f.c.page,1-strength*3);
      f.line(inset.pad,f.bottom,w-inset.pad,f.bottom,f.c.ink,1,1-strength*3);
    }
    return f;
  }
  return {width,height,frames,picture};
}
