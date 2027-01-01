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
  const {binWidth,highlightFrom}=f.plan.project.options;
  // Compute the bin index before subtracting the origin. A value of
  // 9.1 belongs to [9.1, 9.2), even when division rounds just below 91.
  const index=v=>Math.floor(Number((v/binWidth).toPrecision(14)));
  const first=binWidth?index(sorted[0]):0;
  const span=binWidth?index(sorted.at(-1))-first+1:0;
  const fixed=span>0&&span<=64;
  const lo=fixed?first*binWidth:sorted[0];
  const hi=fixed?(first+span)*binWidth:sorted.at(-1);
  const count=fixed?span:hi===lo?1:Math.min(32,Math.ceil(Math.sqrt(values.length)));
  const bins=Array.from({length:count},()=>[]);
  for(const [i,v] of values.entries()){
    const k=fixed?index(v)-first:hi===lo?0:Math.min(count-1,Math.floor(count*(v-lo)/(hi-lo)));
    bins[k].push(i);
  }
  const pitch=(right-left)/count;
  const peak=Math.max(...bins.map(b=>b.length));
  const height=bottom-f.top-80;
  const across=Math.max(1,Math.round(Math.sqrt(peak*pitch*.84/height)));
  const step=Math.min(pitch*.86/across,height/Math.ceil(peak/across),f.phone?44:62);
  const ceiling=Math.max(f.top,bottom-Math.ceil(peak/across)*step-90);
  const spare=ceiling-f.top;
  const r=step*.44;
  const medianX=hi===lo?(left+right)/2:mix(left,right,(median-lo)/(hi-lo));
  const label='Median  '+f.tick(median);
  const size=spare>80?Math.min(38,Math.floor((right-left)/width(label,1))):15;
  const x=clamp(medianX-width(label,size)/2,left,right-width(label,size));
  const y=f.top+Math.min(spare*.48,110)+size/2;
  f.text(label,x,y,size,c.blue,'start',{role:'median',weight:600});
  f.line(medianX,y+size*1.9,medianX,bottom,c.blue,1,.6,{role:'median-line'});
  let selected;
  for(const [k,bin] of bins.entries()){
    for(const [j,i] of bin.entries()){
      const x=left+(k+.5)*pitch+(j%across-(across-1)/2)*step;
      const y=bottom-step*(Math.floor(j/across)+.55)*grow;
      if(i===f.focus) selected={x,y};
      const lit=Number.isFinite(highlightFrom)?values[i]>=highlightFrom:i===f.focus;
      f.dot(x,y,r*grow,lit?c.blue:c.ink,lit?1:.77,{role:'sample',record:[i]});
      f.target(x,y,i,data.series[i].name,values[i]);
    }
  }
  if(fixed){
    const spacing=Math.max(1,Math.ceil(39/pitch));
    const stride=[1,2,5,10,20,50].find(n=>n>=spacing)??spacing;
    for(let i=0;i<count;i++){
      const n=first+i;
      if(n%stride!==0) continue;
      const label=f.tick(Number((n*binWidth).toPrecision(12)));
      f.text(label,left+i*pitch,bottom+20,12,c.quiet,i?'middle':'start',{mono:true,role:'tick'});
    }
  }else if(lo===hi) f.text(f.tick(lo),medianX,bottom+20,12,c.quiet,'middle',{mono:true});
  else ticks(f,Array.from({length:count+1},(_,i)=>Number(mix(lo,hi,i/count).toPrecision(4))),i=>left+i*pitch,v=>f.tick(v));
  const s=data.series[f.focus];
  if(fixed&&selected&&grow===1){
    const {x,y}=selected;
    const size=f.phone?14:17;
    const label=short(s.name.split(' · ')[0]+'  '+f.tick(s.values[0]),right-left,size);
    const ty=Math.max(f.top+60,y-Math.max(70,r*4));
    const tx=clamp(x+8,left+width(label,size),right);
    f.line(x,ty+15,x,y,c.blue,1,1,{role:'event-leader'});
    f.text(label,tx,ty,size,c.blue,'end',{weight:600,halo:4,role:'event-name'});
  }else if(s&&!fixed) f.text(short(s.name+'   '+f.format(s.values[0]),right-left,13),(left+right)/2,y+size*.7+14,13,c.ink,'middle',{halo:4});
}

function ordinal(n){
  const suffix=n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'})[n%10]||'th';
  return n+suffix;
}

export function rank(f){
  const {c,data,grow,time,focus}=f;
  const size=f.phone?12:15;
  const label=Math.min(f.w*.32,Math.max(...data.series.map(s=>width(s.name,size)))+8);
  const compare=f.plan.project.options.compareName;
  const subject=data.series.find(s=>s.name===compare);
  const left=f.left+(subject?45:32),right=f.right-label-12;
  const years=data.years;
  const x=i=>mix(left,right,(at(years,i)-years[0])/(years.at(-1)-years[0]));
  const last=Math.max(data.series.length,...data.series.flatMap(s=>s.values));
  const dense=last>14;
  if(!dense) room(f,last*(size+9));
  const y=v=>mix(f.top,f.bottom,(v-1)/(last-1));
  f.noBaseline=true;
  const rows=[];
  const now=time*grow;
  if(subject){
    const first=subject.values[0];
    f.text(ordinal(first),left-10,y(first),12,c.ink,'end',{mono:true,weight:600,role:'rank-start'});
  }
  for(let i=1;i<=last;i++){
    if(subject&&Math.abs(y(subject.values[0])-y(i))<17) continue;
    if(dense&&i!==1&&i%5!==0) continue;
    f.text(i,left-12,y(i),12,c.quiet,'end',{mono:true});
    f.line(left,y(i),right,y(i),c.hair,1,1,{role:'grid'});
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
    const faint=dense&&i!==focus;
    const path=curve(points);
    f.shape(path,colour,i===focus?3:faint?1:1.75,faint?.5:1);
    for(const [j,[a,b]] of points.slice(0,-1).entries()){
      if(!faint) f.dot(a,b,2.6,colour);
      // Split each curve into short hit regions so the whole line can be selected.
      const [u,v]=points[j+1];
      let previous=[a,b];
      for(let step=1;step<=8;step++){
        const t=step/8;
        const px=mix(a,u,1.5*t-1.5*t*t+t*t*t);
        const py=mix(b,v,t*t*(3-2*t));
        f.target(px,py,i,s.name,s.values[j],{time:j,segment:previous});
        previous=[px,py];
      }
    }
    f.dot(x(now),y(value),faint?2:4,colour,faint?.6:1,{record:[i],role:'rank'});
    f.target(x(now),y(value),i,s.name,value);
    if(!faint||s.name===compare||value===1||value===last||value%5===0){
      const place=s===subject&&now===years.length-1?ordinal(value):null;
      rows.push({ideal:y(value),height:size+3+(place?16:0),colour,name:s.name,i,place});
    }
  }
  rows.sort((a,b)=>a.ideal-b.ideal);
  while(rows.reduce((h,r)=>h+r.height+4,0)>f.bottom-f.top+16&&rows.length>1){
    const remove=rows.findLastIndex(r=>r.i!==focus&&r.name!==compare);
    if(remove<0) break;
    rows.splice(remove,1);
  }
  distribute(rows,f.top-8,f.bottom+8,4);
  for(const row of rows){
    f.line(x(now)+4,row.ideal,right+8,row.y,row.colour,1,.45);
    const top=row.y-(row.place?8:0);
    f.text(short(row.name,label,size),right+12,top,size,row.colour);
    if(row.place) f.text(row.place,right+12,top+16,12,row.colour,'start',{mono:true,role:'rank-end'});
    f.target(right+12,row.y,row.i,row.name,'',{span:label,half:row.height/2});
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
