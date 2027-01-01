import {project} from '../map.js';
import {at} from './data.js';
import {room} from './layout.js';
import {pixels} from './regions.js';
import {short} from './axes.js';
import {width} from './scene.js';

export function pyramid(f){
  const {c,data,w,grow,time,phone}=f;
  const size=phone?11:14;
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

export function places(f){
  const {data,c,plan,left,right,time,focus,grow}=f;
  const model=plan.land;
  const radius=Math.min(34,f.w*.052);
  f.noBaseline=true;
  room(f,220);
  const top=f.top+62;
  const shortMap=Math.min(f.bottom-top,(right-left)*.55);
  const count=Math.max(0,Math.min(5,data.series.length,Math.floor((f.bottom-top-shortMap-22)/32)));
  const shapes=pixels(model,left,top,right-left,count?shortMap:f.bottom-top);
  for(const {rings,name} of shapes){
    f.items.push({type:'region',rings,name,base:f.bottom,grow:1,fill:c.hair,stroke:c.page,size:.65});
  }
  const dots=data.series.map((s,i)=>({s,i,v:at(s.values,time)})).sort((a,b)=>b.v-a.v);
  for(const {s,i,v} of dots){
    const [x,y]=model.point(project(s.coords,false));
    const r=radius*Math.sqrt(v/data.peak)*grow;
    f.dot(x,y,r,i===focus?c.Solar:c.blue,.83,{role:'place-dot',record:[i]});
    f.target(x,y,i,s.name,v);
  }
  for(const [k,{s,i,v}] of dots.slice(0,count).entries()){
    const y=top+shortMap+38+32*k;
    const value=f.format(v);
    const fill=i===focus?c.Solar:c.ink;
    f.line(left,y-16,right,y-16,c.hair);
    f.text(short(s.name,right-left-width(value,13,true)-12,14),left,y,14,fill);
    if(!f.between) f.text(value,right,y,13,fill,'end',{mono:true});
    f.target((left+right)/2,y,i,s.name,v,{span:(right-left)/2,half:15});
  }
  const selected=data.series[focus];
  const value=f.format(at(selected.values,time));
  const size=f.phone?16:21;
  f.text(short(selected.name,right-left-width(value,size,true)-10,size),left,f.top+6,size,c.ink,'start',{weight:600});
  f.text(value,right,f.top+6,size,c.Solar,'end',{mono:true});
  f.text(short('Circle area shows '+data.measure.name,right-left,13),left,f.top+33,13,c.quiet);
}
