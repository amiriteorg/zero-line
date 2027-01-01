import {clamp} from './data.js';
import {width} from './scene.js';

// Use the very same observation coordinates as pointer inspection. Only
// label a settled chart, never a partial line or an interpolated value.
export function milestones(f){
  const years=f.plan.project.options.markYears;
  if(!years||f.grow!==1||f.time!==f.end) return;
  const {c,data,plan}=f;
  if(!['lines','climb','stream'].includes(data.kind)) return;
  const size=f.phone?13:16;
  for(const year of years){
    const time=data.years.indexOf(year);
    if(time<0) continue;
    const point=f.targets.find(t=>t.time===time&&t.index===plan.focus);
    if(!point||!Number.isFinite(point.value)) continue;
    const {x,value}=point;
    const y=point.y-(point.half||0);
    const label=year+'   '+f.format(value);
    const span=width(label,size,true);
    const tx=clamp(x-span/2,f.pad,f.w-f.pad-span);
    const ty=data.kind==='stream'?y-38:f.top-20;
    f.line(x,y,x,ty+13,c.blue,1,1,{role:'milestone-line'});
    f.dot(x,y,6,c.page);
    f.dot(x,y,4.2,c.blue,1,{role:'milestone'});
    f.rect(tx-4,ty-size*.7,span+8,size*1.4,c.page);
    f.text(label,tx,ty,size,c.blue,'start',{role:'milestone-label',mono:true,weight:600});
  }
}
