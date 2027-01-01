import {mix} from './data.js';
import {ticks} from './layout.js';
import {width} from './scene.js';
import {short} from './axes.js';

// Pack vertically. Horizontal positions always give the exact observation.
const clouds=new WeakMap();
function pack(series,year,x,r){
  const points=[];
  const diameter=r*2+1;
  for(const [i,s] of series.entries()){
    const v=s.values[year];
    if(!Number.isFinite(v)) continue;
    const px=x(v);
    let offset=0;
    for(const q of points){
      const dx=Math.abs(px-q.x);
      if(dx<diameter) offset=Math.max(offset,q.offset+Math.sqrt(diameter**2-dx**2));
    }
    points.push({x:px,offset,i,v});
  }
  return points;
}

function layouts(plan,x,space,span){
  const previous=clouds.get(plan);
  if(previous?.span===span&&previous.space===space) return previous;
  let r=Math.min(span/65,9),points;
  do{
    points=[0,1].map(j=>pack(plan.data.series,j,x,r));
    if(points.every(row=>row.every(p=>p.offset+2*r<=space))) break;
    r*=.92;
  }while(r>.6);
  const layout={span,space,r,points};
  clouds.set(plan,layout);
  return layout;
}

export function pairedCloud(f){
  const {c,plan,data,focus,bottom,top,time}=f;
  const span=f.right-f.left;
  const gap=(bottom-top-14)/2;
  const x=v=>mix(f.left+10,f.right-10,v/plan.scale.max);
  const {points,r}=layouts(plan,x,gap-48,span);
  const size=f.phone?13:16;
  f.noBaseline=true;
  const first=new Map();
  for(const [j,row] of points.entries()){
    const base=bottom-(1-j)*gap;
    const line=base-gap+17;
    f.line(f.left,base,f.right,base,c.hair);
    f.text(data.years[j],f.left,line,size+1,c.ink,'start',{mono:true,weight:600});
    for(const p of row){
      const active=focus===p.i;
      const from=j&&first.get(p.i);
      const px=from?mix(from.x,p.x,time):p.x;
      const y=base-r-p.offset-3;
      const py=from?mix(from.y,y,time):y;
      if(!j) first.set(p.i,{x:px,y:py});
      if(!j||time>0){
        f.dot(px,py,r,active?c.blue:c.quiet,active?1:.72,{role:'observation',record:[p.i,j]});
        f.target(px,py,p.i,data.series[p.i].name,p.v,{time:j});
      }
      if(!active||j&&time!==1) continue;
      const label=f.format(p.v);
      const name=short(data.series[p.i].name,span-68-width(label,size,true),size);
      f.text(name,f.left+56,line,size,c.blue,'start',{weight:600});
      f.text(label,f.right,line,size,c.blue,'end',{mono:true});
      f.line(px,line+12,px,py-r-1,c.blue,1);
      f.dot(px,py,r+2,c.blue);
    }
  }
  ticks(f,plan.scale.ticks,i=>x(plan.scale.ticks[i]),String);
}
