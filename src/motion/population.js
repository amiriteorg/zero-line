import {at,clamp} from './data.js';
import {room} from './layout.js';
import {pixels} from './regions.js';
import {short} from './axes.js';
import {width} from './scene.js';

export function pyramid(f){
  const {c,data,w,grow,time,phone}=f;
  const size=phone?(f.state.story?12:11):14;
  const gap=Math.min(w*.13,Math.max(...data.series.map(s=>width(s.name,size)))/2+9);
  const space=w/2-gap-f.pad;
  const top=f.top+31;
  room(f,31+data.series.length*(size+6));
  const step=(f.bottom-top)/data.series.length;
  const h=Math.min(step*.86,50);
  f.noBaseline=true;
  for(const [side,label] of ['Men','Women'].entries()){
    const sign=side?1:-1;
    const origin=w/2+sign*gap;
    const fill=side?c.blue:c.ink;
    f.text(label,origin+sign*space/2,f.top+4,size+3,fill,'middle',{weight:600});
    f.text(f.format(data.peak),origin+sign*space,f.bottom+19,size,c.quiet,side?'end':'start',{mono:true});
    f.line(origin,top,origin,f.bottom,c.quiet);
  }
  for(const [i,s] of data.series.entries()){
    const y=f.bottom-step*(i+.5);
    f.text(short(s.name,2*gap-8,size),w/2,y,size,c.quiet,'middle');
    for(const [side,role] of ['male','female'].entries()){
      const v=at(side?s.other:s.values,time);
      const length=v/data.peak*space*grow;
      const left=side?w/2+gap:w/2-gap-length;
      const x=side?left+length:left;
      f.rect(left,y-h/2,length,h,side?c.blue:c.ink,i===f.focus?1:.77,{role,record:[i]});
      f.target(x,y,i,s.name+(side?' women':' men'),v,{half:h/2,row:side});
      const amount=f.format(v);
      if(grow===1&&!f.between&&width(amount,size,true)+14<length&&h>=size+2){
        f.text(amount,x+(side?-6:6),y,size,c.page,side?'end':'start',{mono:true});
      }
    }
  }
}

// Keep a leader to the exact coordinates when neighbouring symbols touch.
function separate(dot,placed,box){
  const [x,y]=dot.origin;
  const r=dot.radius;
  for(let k=0;k<700;k++){
    const length=3*Math.sqrt(k);
    const u=clamp(x+length*Math.cos(k*2.4),box.left+r,box.right-r);
    const v=clamp(y+length*Math.sin(k*2.4),box.top+r,box.bottom-r);
    if(placed.every(q=>Math.hypot(u-q.x,v-q.y)>=r+q.radius+3)) return [u,v];
  }
  return dot.origin;
}

function namePlaces(f,dots,box){
  const taken=[];
  for(const p of dots){
    const {x,y,s,i,radius}=p;
    const size=f.phone?11:14;
    const label=short(s.name,(box.right-box.left)*.39,size);
    const w=width(label,size);
    for(const [x0,y0] of [[x+radius+5,y],[x-radius-5-w,y],[x-w/2,y-radius-11],[x-w/2,y+radius+11],
      [x+radius+4,y-19],[x-radius-4-w,y-19],[x+radius+4,y+19],[x-radius-4-w,y+19]]){
      const u=clamp(x0,box.left,box.right-w);
      if(y0<box.top+8||y0>box.bottom-8) continue;
      if(taken.some(q=>u<q.right+5&&u+w>q.left-5&&Math.abs(q.y-y0)<size+6)) continue;
      if(dots.some(q=>Math.hypot(q.x-clamp(q.x,u,u+w),Math.max(0,Math.abs(q.y-y0)-size/2))<q.radius+2)) continue;
      f.text(label,u,y0,size,f.c.ink,'start',{role:'place-name',halo:3,record:[i]});
      taken.push({left:u,right:u+w,y:y0});
      break;
    }
  }
}

export function places(f){
  const {data,c,plan,left,right,time,focus,grow}=f;
  const model=plan.land;
  const dense=data.series.length>20;
  const radius=dense?Math.min(7,f.w*.011):Math.min(30,f.w*.046,(f.bottom-f.top)*.065);
  f.noBaseline=true;
  room(f,220);
  const top=f.top+(model.local?77:56);
  const box={left,right,top,bottom:f.bottom};
  const shapes=pixels(model,left,top,right-left,f.bottom-top);
  for(const {rings,name} of shapes){
    f.items.push({type:'region',rings,name,base:f.bottom,grow:1,fill:c.hair,stroke:c.page,size:.65});
  }
  const dots=data.series.map((s,i)=>({s,i,v:at(s.values,time)})).sort((a,b)=>b.v-a.v);
  const limit=plan.project.options.highlightFrom;
  const grouped=Number.isFinite(limit);
  // Paint larger, highlighted epicentres last in crowded regions.
  if(grouped) dots.reverse();
  const placed=[];
  for(const dot of dots){
    const {s,i,v}=dot;
    dot.origin=model.point(model.locate(s.coords));
    const lit=v>=limit;
    dot.radius=radius*(grouped?(lit?1.45:.65):Math.sqrt(v/data.peak));
    const [x,y]=dense?dot.origin:separate(dot,placed,box);
    Object.assign(dot,{x,y});
    placed.push(dot);
    if(Math.hypot(x-dot.origin[0],y-dot.origin[1])>1){
      f.line(...dot.origin,x,y,c.ink,1);
      f.dot(...dot.origin,2,c.ink);
    }
    const fill=grouped?(lit?c.blue:c.quiet):i===focus?c.Solar:c.blue;
    f.dot(x,y,dot.radius*grow,fill,grouped&&lit?1:.83,{role:'place-dot',record:[i]});
    f.target(x,y,i,s.name,v);
  }
  if(!dense) namePlaces(f,dots,box);
  const selected=data.series[focus];
  const value=f.format(at(selected.values,time));
  const size=f.phone?16:21;
  f.text(short(selected.name,right-left-width(value,size,true)-10,size),left,f.top+6,size,c.ink,'start',{weight:600});
  if(!f.between) f.text(value,right,f.top+6,size,c.Solar,'end',{mono:true});
  const key=grouped?'Large dots · '+data.measure.name+' '+limit+' or higher':'Circle area shows '+data.measure.name;
  f.text(short(key,right-left,13),left,f.top+33,13,grouped?c.blue:c.quiet);
  if(model.local) f.text('Approximate coast at this scale',left,f.top+52,12,c.quiet);
}
