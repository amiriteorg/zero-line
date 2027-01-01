import {at,clamp,mix} from './data.js';
import {curve,distribute,width} from './scene.js';
import {short,position} from './axes.js';
import {room,ticks} from './layout.js';
import {domain} from '../layout.js';

export function distribution(f){
  room(f,180);
  const {data,c,left,right,bottom,grow}=f;
  const values=data.series.map(s=>s.values[0]);
  const sorted=values.slice().sort((a,b)=>a-b);
  const mid=Math.floor(values.length/2);
  const median=Number(((sorted[mid]+sorted[values.length-1-mid])/2).toPrecision(14));
  const lo=sorted[0],hi=sorted.at(-1);
  const count=hi===lo?1:Math.min(32,Math.ceil(Math.sqrt(values.length)));
  const bins=Array.from({length:count},()=>[]);
  for(const [i,v] of values.entries()){
    const k=hi===lo?0:Math.min(count-1,Math.floor(count*(v-lo)/(hi-lo)));
    bins[k].push(i);
  }
  const pitch=(right-left)/count;
  const peak=Math.max(...bins.map(b=>b.length));
  const step=Math.min(pitch,(bottom-f.top-80)/peak,f.phone?44:62);
  const ceiling=Math.max(f.top,bottom-peak*step-90);
  const spare=ceiling-f.top;
  const r=step*.44;
  const medianX=hi===lo?(left+right)/2:mix(left,right,(median-lo)/(hi-lo));
  const label='Median  '+f.tick(median);
  const size=spare>80?Math.min(38,Math.floor((right-left)/width(label,1))):15;
  const x=clamp(medianX-width(label,size)/2,left,right-width(label,size));
  const y=f.top+Math.min(spare*.48,110)+size/2;
  f.text(label,x,y,size,c.blue,'start',{role:'median',weight:600});
  f.line(medianX,y+size*1.9,medianX,bottom,c.blue,1,.6);
  for(const [k,bin] of bins.entries()){
    const x=left+(k+.5)*pitch;
    for(const [j,i] of bin.entries()){
      const y=bottom-step*(j+.55)*grow;
      const focus=i===f.focus;
      f.dot(x,y,r*grow,focus?c.blue:c.ink,focus?1:.77,{role:'sample',record:[i]});
      f.target(x,y,i,data.series[i].name,values[i]);
    }
  }
  if(lo===hi) f.text(f.tick(lo),medianX,bottom+20,12,c.quiet,'middle',{mono:true});
  else ticks(f,Array.from({length:count+1},(_,i)=>Number(mix(lo,hi,i/count).toPrecision(4))),i=>left+i*pitch,v=>f.tick(v));
  const s=data.series[f.focus];
  if(s) f.text(short(s.name+'   '+f.format(s.values[0]),right-left,13),(left+right)/2,y+size*.7+14,13,c.ink,'middle',{halo:4});
}

export function rank(f){
  const {c,data,grow,time,focus}=f;
  const size=f.phone?12:15;
  const label=Math.min(f.w*.32,Math.max(...data.series.map(s=>width(s.name,size)))+8);
  const left=f.left+32,right=f.right-label-12;
  const years=data.years;
  const x=i=>mix(left,right,(at(years,i)-years[0])/(years.at(-1)-years[0]));
  const last=Math.max(data.series.length,...data.series.flatMap(s=>s.values));
  room(f,last*(size+9));
  const y=v=>mix(f.top,f.bottom,(v-1)/(last-1));
  f.noBaseline=true;
  const rows=[];
  const now=time*grow;
  for(let i=1;i<=last;i++){
    f.text(i,left-12,y(i),12,c.quiet,'end',{mono:true});
    f.line(left,y(i),right,y(i),c.hair);
  }
  const order=data.series.map((s,i)=>i).sort((a,b)=>Number(a===focus)-Number(b===focus));
  for(const i of order){
    const s=data.series[i];
    const colour=i===focus?c.blue:c.quiet;
    const points=[];
    for(let k=0;k<=now;k++){
      const v=s.values[k];
      points.push([x(k),y(v)]);
      f.target(x(k),y(v),i,s.name,v,{time:k});
    }
    const value=at(s.values,now);
    if(!Number.isInteger(now)) points.push([x(now),y(value)]);
    f.shape(curve(points),colour,i===focus?3:1.75);
    for(const [a,b] of points.slice(0,-1)) f.dot(a,b,2.6,colour);
    f.dot(x(now),y(value),4,colour,1,{record:[i],role:'rank'});
    f.target(x(now),y(value),i,s.name,value);
    rows.push({ideal:y(value),height:size+3,colour,name:s.name});
  }
  rows.sort((a,b)=>a.ideal-b.ideal);
  distribute(rows,f.top-8,f.bottom+8,4);
  for(const row of rows){
    f.line(x(now)+4,row.ideal,right+8,row.y,row.colour,1,.45);
    f.text(short(row.name,label,size),right+12,row.y,size,row.colour);
  }
  ticks(f,data.years,x,String);
}

export function waterfall(f){
  f.noBaseline=true;
  const {data,c,phone,grow}=f;
  const size=phone?12:15;
  const series=data.series;
  const scale=domain(series.flatMap(s=>[s.start,s.finish]));
  const amounts=Math.min((f.right-f.left)*.48,Math.max(...series.map(s=>width(f.format(s.values[0]),size,true))));
  const names=Math.min(f.w*.28,Math.max(...series.map(s=>width(s.name,size)))+8);
  const left=f.left+names+6,right=f.right-amounts-10;
  room(f,series.length*30);
  const step=(f.bottom-f.top)/series.length;
  const h=Math.min(step*.64,52);
  const x=position(scale,left,right);
  f.line(x(0),f.top,x(0),f.bottom,c.quiet);
  for(const [i,s] of series.entries()){
    const y=f.top+step*(i+.5);
    const total=i===series.length-1;
    const start=x(s.start*grow),finish=x(s.finish*grow);
    const amount=s.values[0];
    const fill=total||s.subtotal?c.blue:amount<0?c.Solar:c.ink;
    f.rect(Math.min(start,finish),y-h/2,Math.abs(start-finish),h,fill,1,
      {role:'bridge',record:[i,s.start,s.finish],head:{x:finish,y,r:5,square:true}});
    if(!total) f.line(finish,y+h/2,finish,y+step-h/2,c.quiet,1);
    f.target(finish,y,i,s.name,amount);
    f.text(short(s.name,names,size),f.left,y,size,c.ink);
    if(grow===1) f.text(f.format(amount),f.right,y,size,fill,'end',{mono:true});
  }
}
