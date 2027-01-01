import {mix,clamp} from './data.js';
import {width,wrap} from './scene.js';
import {grid,numericLabels,position,short} from './axes.js';

function point(s,time){
  const a=s.points[Math.floor(time)],b=s.points[Math.ceil(time)];
  if(a&&b) return a.map((v,i)=>mix(v,b[i],time%1));
}

function fit(points){
  const n=points.length;
  const x=points.reduce((s,p)=>s+p.x,0)/n;
  const y=points.reduce((s,p)=>s+p.y,0)/n;
  const xx=points.reduce((s,p)=>s+(p.x-x)**2,0);
  const xy=points.reduce((s,p)=>s+(p.x-x)*(p.y-y),0);
  return t=>y+(t-x)*xy/(xx||1);
}

export function scatter(f){
  const {plan,data,c,time,grow,phone}=f;
  const radius=data.series.length>=5?phone?10:15:phone?13:24;
  const a=data.xy[0],b=data.xy[1];
  const size=phone?(f.state.inset?13:12):14;
  f.top+=26;
  f.bottom-=30;
  const right=f.right-radius;
  const {left,y}=grid(f,plan.scale,right);
  const x=position(data.xScale,left+radius,right);
  f.baseline=left;
  const plot=v=>mix(f.bottom,y(v),grow);
  f.text(short(b.name,f.right-f.left,size),f.left,f.top-25,size,c.quiet);
  f.text(short(a.name,f.right-f.left,size),f.right,f.bottom+43,size,c.quiet,'end');
  numericLabels({...f,data:{unit:a.name.includes('%')?'%':''}},data.xScale,left+radius,right);
  const points=[];
  for(const [i,s] of data.series.entries()){
    const now=point(s,time);
    if(!now) continue;
    const [u,v,z]=now;
    const r=radius*Math.sqrt(z/data.maxArea)*grow;
    const px=x(u),py=plot(v);
    const value=f.format(u,a.name.includes('%')?'%':'',a.digits)+' · '+f.format(v,data.unit,b.digits);
    const trail=[];
    for(let j=Math.max(0,Math.floor(time)-4);j<time;j++){
      const p=s.points[j];
      if(p) trail.push([x(p[0]),plot(p[1])]);
      else trail.length=0;
    }
    if(trail.length) f.shape([...trail,[px,py]],i===f.focus?c.blue:c.quiet,1.3,.55);
    points.push({x:px,y:py,r,name:s.name,value,v,i});
    f.target(px,py,i,s.name,value);
  }
  if(plan.project.options.trend&&points.length>=2){
    const predict=fit(points);
    const min=Math.min(...points.map(p=>p.x)),max=Math.max(...points.map(p=>p.x));
    f.line(min,predict(min),max,predict(max),c.quiet,1.5);
  }
  const largest=points.slice().sort((a,b)=>b.r-a.r);
  const focus=f.state.focus??(plan.project.options.highlight?f.focus:largest[0]?.i);
  const options=plan.project.options;
  function priority(p){
    if(p.i===focus) return 2;
    if(options.compareName&&(p.name===options.compareName||p.name===options.highlight)) return 1;
    return 0;
  }
  const aPoint=points.find(p=>p.name===options.highlight);
  const bPoint=points.find(p=>p.name===options.compareName);
  const compare=aPoint&&bPoint&&aPoint!==bPoint&&bPoint.v>0;
  if(compare&&grow===1&&!f.between){
    const ratio=f.format(aPoint.v/bPoint.v,'',1,true)+'×';
    if(width(b.name,size)+width(ratio,size,true)+16<right-f.left){
      f.text(ratio,right,f.top-25,size+1,c.blue,'end',{mono:true,weight:600,role:'ratio'});
    }
  }
  for(const p of largest.slice().sort((a,b)=>priority(a)-priority(b))){
    const lit=priority(p)>0;
    f.dot(p.x,p.y,p.r,lit?c.blue:c.quiet,lit?1:f.state.focus==null?.69:.29,{role:'bubble',record:[p.i]});
  }
  const labels=[];
  if(grow<.6) return;
  for(const p of largest.sort((a,b)=>priority(b)-priority(a))){
    if(labels.length>=(phone?6:11)) break;
    const lit=priority(p)>0;
    const value=compare?f.format(p.v,data.unit,b.digits):p.value;
    const names=wrap(p.name,(right-left)*.85,size);
    const w=Math.max(...names.map(name=>width(name,size)),lit?width(value,11,true):0);
    const h=(lit?37:18)+(names.length-1)*(size+4);
    const spots=[[p.x+p.r+5,p.y-h/2],[p.x-w-p.r-5,p.y-h/2],[p.x-w/2,p.y-p.r-h-3],[p.x-w/2,p.y+p.r+3]];
    // Close to an axis the named points often have neighbours on all
    // four sides. Try diagonal and more distant slots with a leader.
    if(lit){
      for(let d=p.r+6;d<120;d+=8){
        for(const x of [p.x+d,p.x-w-d,p.x-w/2]){
          for(const y of [p.y-h-d,p.y+d,p.y-h/2]){
            spots.push([clamp(x,left,f.right-w),clamp(y,f.top,f.bottom-h)]);
          }
        }
      }
    }
    let chosen;
    for(const [u,v] of spots){
      if(u<left||u+w>f.right||v<f.top||v+h>f.bottom) continue;
      if(points.some(q=>q.x+q.r>u-2&&q.x-q.r<u+w+2&&q.y+q.r>v-2&&q.y-q.r<v+h+2)) continue;
      if(labels.some(q=>q.x+q.w>u-4&&q.x<u+w+4&&q.y+q.h>v-3&&q.y<v+h+3)) continue;
      chosen=[u,v];
      break;
    }
    if(!chosen&&!priority(p)) continue;
    const [tx,ty]=chosen||[clamp(p.x-w/2,left,f.right-w),clamp(p.y-p.r-h-5,f.top,f.bottom-h)];
    const u=clamp(p.x,tx,tx+w);
    const v=clamp(p.y,ty,ty+h);
    const distance=Math.hypot(u-p.x,v-p.y);
    if(distance>p.r+7){
      const t=(p.r+1)/distance;
      f.line(mix(p.x,u,t),mix(p.y,v,t),u,v,c.blue,1,.85,{role:'point-leader'});
    }
    labels.push({x:tx,y:ty,w,h});
    names.forEach((name,i)=>f.text(name,tx,ty+9+i*(size+4),size,lit?c.ink:c.quiet,'start',{halo:4,weight:lit?620:480,role:'name'}));
    if(lit) f.text(value,tx,ty+h-9,11,c.blue,'start',{mono:true,halo:4,role:'value'});
  }
}
