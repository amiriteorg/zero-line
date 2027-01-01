import {at,clamp,mix} from './data.js';
import {ticks} from './layout.js';
import {width,wrap} from './scene.js';

// A dot never moves sideways to make room. Fit it above earlier dots and
// let its support taper beyond the contact distance to avoid sudden drops.
function stack(points,r){
  const diameter=2*r+1;
  let height=0;
  for(const [j,p] of points.entries()){
    let level=r+2;
    for(let i=0;i<j;i++){
      const q=points[i];
      const dx=Math.abs(q.x-p.x);
      if(dx>diameter*1.35) continue;
      const up=dx<diameter?Math.sqrt(diameter**2-dx**2):0;
      const contact=Math.min(1,(1.35-dx/diameter)/.35);
      level=Math.max(level,(q.level+up)*contact);
    }
    p.level=level;
    height=Math.max(height,level+r);
  }
  return height;
}

export function zero(f){
  const {c,plan,data,time,phone,grow,bottom,top}=f;
  const {min:low,max:high}=plan.scale;
  const maxRadius=phone?14:23;
  const x=v=>mix(f.left+maxRadius,f.right-maxRadius,(v-low)/(high-low));
  const points=[];
  // Source order is stable as values cross. Sorting by value would
  // make each dot support the next along the whole distribution.
  for(const i of data.series.keys()){
    const s=data.series[i];
    const v=at(s.values,time);
    if(v!==null) points.push({x:x(v),v,i,s});
  }
  const cap=bottom-top-68;
  let r=maxRadius;
  if(stack(points,r)>cap){
    let lo=0,hi=r;
    for(let step=0;step<9;step++){
      r=(lo+hi)/2;
      if(stack(points,r)>cap) hi=r;
      else lo=r;
    }
    r=lo;
    stack(points,r);
  }
  r*=grow;
  for(const v of plan.scale.ticks) f.line(x(v),top,x(v),bottom,c.hair,1,1,{role:'grid'});
  for(const p of points){
    p.y=bottom-p.level*grow;
    const past=at(p.s.values,Math.max(0,time-4));
    if(past===null||past===p.v) continue;
    const from=x(past);
    const lit=f.focus===p.i;
    f.shape([[from,p.y],[p.x,p.y-r],[p.x,p.y+r]],null,0,lit?.65:.21,lit?c.blue:c.ink,{fade:[p.x,p.y,from,p.y]});
  }
  if(plan.project.options.median){
    const sorted=points.map(p=>p.v).sort((a,b)=>a-b);
    const mid=Math.floor(sorted.length/2);
    const median=(sorted[mid]+sorted[sorted.length-1-mid])/2;
    const px=x(median);
    f.line(px,top+28,px,bottom,c.blue,1.5,1,{role:'median-line'});
    const words='Median  '+f.tick(median);
    const half=width(words,18)/2;
    f.text(words,clamp(px,f.left+half,f.right-half),top+9,18,c.blue,'middle',{role:'median',weight:600});
  }
  const chosen=points.find(p=>p.i===f.focus)||points[0];
  for(const p of points){
    f.dot(p.x,p.y,r,chosen===p?c.blue:c.ink,chosen===p?1:f.state.focus==null?.76:.36,{role:'country',record:[p.i,p.v]});
    const table=plan.project.table;
    const code=table.columns[1]?.name==='Code'&&table.rows[p.i]?.[1];
    if(r>=18&&typeof code==='string'&&code.length<=3&&f.state.focus==null&&chosen!==p){
      f.text(code,p.x,p.y,f.state.story?12:11,c.page,'middle',{mono:true,weight:620,role:'code'});
    }
    f.target(p.x,p.y,p.i,p.s.name,p.v);
  }
  if(chosen&&grow>.3&&!plan.project.options.median){
    const {x,y,v,s}=chosen;
    const size=phone?16:18;
    const label=f.format(v);
    const names=wrap(s.name,Math.min(f.w-f.pad*2-12,190),size);
    const half=Math.max(...names.map(name=>width(name,size)),width(label,14,true))/2+5;
    const line=size+4;
    const height=names.length*line+14;
    let best;
    for(const dx of [0,half+r+4,-half-r-4]){
      const tx=clamp(x+dx,f.pad+half,f.w-f.pad-half);
      let base=y-r-16;
      const nearby=points.filter(p=>Math.abs(p.x-tx)<half+r).sort((a,b)=>b.y-a.y);
      for(const q of nearby){
        if(q.y-r<base+10&&q.y+r>base-height) base=q.y-r-16;
      }
      const cost=Math.abs(x-tx)*1.8+y-base;
      if(!best||cost<best.cost) best={tx,base,cost};
    }
    const {tx,base}=best;
    f.line(x,y-r-2,tx,base+9,c.blue,1);
    names.forEach((name,j)=>f.text(name,tx,base-(names.length-j)*line,size,c.ink,'middle',{weight:600,halo:4}));
    f.text(label,tx,base,14,c.blue,'middle',{mono:true,halo:4,role:'value'});
  }
  ticks(f,plan.scale.ticks,i=>x(plan.scale.ticks[i]),v=>f.tick(v));
}
