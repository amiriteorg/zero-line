import {at} from './data.js';
import {curve,distribute,width,yearX} from './scene.js';
import {grid,short} from './axes.js';
import {ticks} from './layout.js';

function endLabels(f,points,space,size){
  const {c,focus}=f;
  const rows=[];
  const compact=points.length>8||points.length*(size+9)+20>f.bottom-f.top;
  // With many lines, always label the selection first. Only use spare
  // room for other names whose endpoints are far enough apart.
  for(const p of points.sort((a,b)=>Number(b.i===focus)-Number(a.i===focus)||a.ideal-b.ideal)){
    if(compact&&rows.some(r=>Math.abs(p.ideal-r.ideal)<(r.i===focus?42:25))) continue;
    rows.push({...p,height:p.i===focus?size+22:size+2});
  }
  rows.sort((a,b)=>a.ideal-b.ideal);
  distribute(rows,f.top,f.bottom,6);
  for(const {i,ideal,y,value,name} of rows){
    const lit=i===focus;
    const colour=lit?c.blue:c.quiet;
    const left=f.right+16;
    f.line(f.right+2,ideal,left-4,y,colour,1,.8);
    f.text(short(name,space-16,size),left,y-(lit?9:0),size,lit?c.ink:c.quiet,'start',
      {weight:lit?650:510,role:'name',record:[i]});
    if(lit) f.text(short(f.format(value),space-16,13),left,y+10,13,c.blue,'start',{mono:true,role:'value'});
  }
}

export function climb(f){
  const {data,plan,c,top,bottom,phone,time,grow,focus}=f;
  const size=phone?13:15;
  const widest=Math.max(58,...data.series.map(s=>width(s.name,size)));
  const space=Math.min(widest+19,(f.right-f.left)*.32,185);
  f.right-=space;
  const axis=grid(f,plan.scale);
  f.left=axis.left;
  f.baseline=f.left;
  f.baselineEnd=f.right;
  const x=i=>yearX(f,i);
  const y=v=>axis.y(v*grow);
  const labels=[];
  // Draw the selected line last without hiding the traces below it.
  for(const i of plan.order.filter(i=>i!==focus).concat(focus)){
    const s=data.series[i];
    const current=at(s.values,time);
    const lit=i===focus;
    const path=[],future=[];
    function flush(){
      if(future.length>1) f.shape(curve(future),c.quiet,1,.21);
      future.length=0;
      if(!path.length) return;
      const edge=curve(path);
      if(lit){
        const area=[...edge,[path.at(-1)[0],bottom],[path[0][0],bottom]];
        f.shape(area,null,0,.32,c.blue,{fade:[0,top,0,bottom]});
      }
      f.shape(edge,lit?c.blue:c.quiet,lit?2.8:1.45,lit?1:data.series.length>8?.48:.93,
        null,{role:'ridge',record:[i,bottom,(bottom-top)*grow/plan.max]});
      path.length=0;
    }
    for(const [j,v] of s.values.entries()){
      if(v==null){
        flush();
        continue;
      }
      const point=[x(j),y(v)];
      f.target(...point,i,s.name,v,{time:j});
      if(j<=time) path.push(point);
      if(j>=time) future.push(point);
      if(j===Math.floor(time)&&time!==j&&current!=null){
        const tip=[x(time),y(current)];
        path.push(tip);
        future.push(tip);
      }
    }
    flush();
    if(current==null) continue;
    const px=x(time),py=y(current);
    f.target(px,py,i,s.name,current);
    if(lit||data.series.length<=8) f.dot(px,py,lit?4.3:2.6,lit?c.blue:c.quiet);
    if(grow>.98) labels.push({i,name:s.name,value:current,ideal:py});
  }
  endLabels(f,labels,space,size);
  ticks(f,data.years,x,String);
}
