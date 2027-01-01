import {journey} from '../story/travel.js';
import {prepare,frame} from '../motion/frame.js';
import {clamp} from '../motion/data.js';
import {headline} from '../motion/format.js';
import {scene,wrap} from '../motion/scene.js';
import {passage,selectedTime,timeAt,yearText} from '../story/transition.js';

export const fps=30;

function chapter(project){
  const words=[project.title,project.sentence].join(' ').match(/\S+/g)||[];
  const plan=prepare(project);
  const reading=Math.max(2,Math.ceil(words.length/3))*fps;
  return {plan,reading,time:selectedTime(plan)};
}

function caption(plan,w,h,night,index,count){
  const {project,data}=plan;
  const f=scene(w,h,night);
  const {c}=f;
  const compact=h<=w;
  const pad=compact?Math.round(w*.036):20;
  const room=w-2*pad;
  const tall=h>w*1.5;
  const small=compact?11.5:13;
  const credit=[project.footnote,project.source&&'Source: '+project.source].filter(Boolean).join(' · ');
  const lines=wrap(credit,room,small);
  const bottom=pad+lines.length*(small+3);
  lines.forEach((s,i)=>f.text(s,pad,h-bottom+8+i*(small+3),small,c.quiet,'start',{role:'credit'}));
  let y=pad;
  if(count>1||data.years[0]!=null){
    if(count>1) f.text((index+1)+' / '+count,pad,y+8,15,c.ink,'start',{mono:true});
    const x=pad+(count>1?68:0);
    f.line(x,y+8,w-pad-64,y+8,c.hair,2);
    y+=tall?38:compact?25:30;
  }
  function block(text,size,role,weight,fill=c.ink){
    const rows=role==='title'?headline(text,room,size):wrap(text,room,size);
    for(const s of rows){
      f.text(s,pad,y+size/2,size,fill,'start',{role,weight});
      y+=Math.ceil(size*(role==='title'?1.1:1.26));
    }
    if(rows.length) y+=tall?12:compact?5:7;
  }
  block(project.title||data.kind,tall?31:w>700?30:compact?22:25,'title',650);
  block(project.sentence,tall?18:w>700?18:compact?14:15,'sentence',500);
  block(project.subtitle,tall?14:compact?12:13,'subtitle',480,c.quiet);
  return {items:f.items,pad,top:y,bottom};
}

function dim(items,opacity){
  const words=clamp(2*opacity-1);
  return items.map(t=>({...t,opacity:(t.opacity??1)*(t.type==='text'?words:opacity)}));
}

function schedule(steps){
  let frames=0;
  const story=steps.length>1;
  for(const [index,step] of steps.entries()){
    const previous=steps[index-1];
    const path=passage(previous,step);
    if(!story){
      path.from=0;
      path.to=step.plan.data.years.length-1;
    }
    const distance=Math.abs(path.to-path.from);
    // Each observed year lands exactly on a frame for ordinary timelines.
    // The single chart holds one second at the start and three at the end.
    const lead=story?Number(path.fade)*fps:fps;
    const duration=story?Math.min(distance*18,15*fps):Math.max(6*fps,Math.min(distance*18,15*fps),step.reading);
    const hold=story?step.reading:3*fps;
    const start=frames;
    const move=start+lead;
    const end=move+duration;
    frames=end+hold;
    Object.assign(step,{path,start,move,end,stop:frames});
  }
  return frames;
}

function compose(step,n){
  const {plan,state,w,h,move,end,path}=step;
  const progress=end>move?clamp((n-move)/(end-move)):1;
  const time=timeAt(path,progress);
  const phase=state.continuous?n/fps*.32:0;
  const reveal=state.continuous&&plan.data.years.length===1&&['distribution','waterfall','places','pyramid','globe','locator','seats','pie','ring','cycle','radial'].includes(plan.data.kind);
  const grow=reveal?1-(1-clamp(n/(2*fps)))**3:1;
  const current=frame(plan,w,h,{...state,time,phase,grow});
  if(current.h>h||current.pages>1) throw Error('Choose a taller frame or fewer rows.');
  current.title=plan.project.title;
  const {inset}=state;
  current.items.push(...inset.items);
  const label=yearText(plan.data.years,time,current.items.some(t=>t.role==='value'));
  if(label){
    const x=w-inset.pad;
    if(current.between) current.rect(x-245,inset.pad-6,246,28,current.c.page);
    current.text(label,x,inset.pad+8,current.between?14:18,current.c.blue,'end',{mono:true,role:'year'});
  }
  return current;
}

export function sequence(charts,width,height){
  // Lay out at the viewing width. The canvas supplies the extra resolution.
  const w=width>height?844:390;
  const h=w*height/width;
  const night=charts[0].options.night!==false;
  const steps=charts.map(chapter);
  const frames=schedule(steps);
  for(const [i,step] of steps.entries()){
    const inset=caption(step.plan,w,h,night,i,steps.length);
    const state={story:true,still:true,night,inset,dense:steps.length>1,continuous:steps.length===1,mode:step.plan.project.moment?.mode||0};
    Object.assign(step,{w,h,state});
  }
  // Changing the sentence must not rescale a line halfway through its run.
  for(let i=0;i<steps.length;){
    let j=i+1;
    while(steps[j]?.path.travel) j++;
    const insets=steps.slice(i,j).map(step=>step.state.inset);
    for(const key of ['top','bottom']){
      const extent=Math.max(...insets.map(inset=>inset[key]));
      for(const inset of insets) inset[key]=extent;
    }
    i=j;
  }
  for(const [index,step] of steps.entries()){
    const {plan,state,time}=step;
    const test=frame(plan,w,h,{...state,time});
    if(test.h>h||test.pages>1||test.bottom<=test.top){
      throw Error('Step '+(index+1)+' needs more room. Choose a taller frame, shorten the text or use fewer rows.');
    }
  }
  function picture(n){
    const i=steps.findIndex(s=>n<s.stop);
    const next=steps[i];
    const {path,start,move,end}=next;
    const previous=steps[i-1];
    if(path.fade&&n<move){
      const blend=(n-start)/(move-start);
      // Leave three frames at either end for the change of caption.
      if(next.flight===undefined) next.flight=journey(compose(previous,start-1),compose(next,move))||null;
      if(next.flight) return next.flight((n-start-3)/24);
      const old=compose(previous,start-1);
      const incoming=compose(next,n);
      incoming.items.splice(0,incoming.items.length,...dim(old.items,1-blend),...dim(incoming.items,blend));
      return incoming;
    }
    if(path.travel&&n<(move+end)/2){
      return compose({...next,plan:previous.plan,state:previous.state},n);
    }
    return compose(next,n);
  }
  return {width,height,frames,picture};
}
