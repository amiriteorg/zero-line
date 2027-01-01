import {guides} from './scatter-guides.js';
import {at,mix,clamp} from './data.js';
import {width,wrap} from './scene.js';
import {grid,numericLabels,position,short} from './axes.js';

function point(s,time){
  const a=s.points[Math.floor(time)],b=s.points[Math.ceil(time)];
  if(a&&b) return a.map((v,i)=>mix(v,b[i],time%1));
}

export function scatter(f){
  const {plan,data,c,time,grow,phone}=f;
  const radius=data.series.length>=5?phone?10:15:phone?13:24;
  const a=data.xy[0],b=data.xy[1];
  const size=phone?(f.state.inset?13:12):14;
  f.top+=26;
  f.bottom-=30;
  const right=f.right-radius;
  const log=plan.project.options.logIncome&&data.series.every(s=>s.points.every(p=>!p||p[0]>0));
  const min=log?at(data.floors,time):plan.scale.min;
  const scale=log?{...plan.scale,min,ticks:plan.scale.ticks.filter(v=>v>=min)}:plan.scale;
  const valueSize=log?size:f.state.story?12:11;
  if(log&&plan.project.options.markYears){
    // Leave room above the cloud for the five-year summary.
    f.top+=42;
  }
  const {left,y}=grid(f,scale,right);
  const x=log?v=>mix(left+radius,right,(Math.log10(v)-data.logRange[0])/(data.logRange[1]-data.logRange[0])):position(data.xScale,left+radius,right);
  f.baseline=left;
  const plot=v=>mix(f.bottom,y(v),grow);
  f.text(short(b.name,f.right-f.left,size),f.left,f.top-(log&&plan.project.options.markYears?67:25),size,c.quiet);
  f.text(short(a.name+(log?' · log scale':''),f.right-f.left,size),f.right,f.bottom+43,size,c.quiet,'end');
  if(log){
    for(const n of [200,1000,10000,100000]) f.text(n.toLocaleString('en-US'),x(n),f.bottom+19,phone?11:14,c.quiet,'middle',{mono:true});
  }else numericLabels({...f,data:{unit:a.name.includes('%')?'%':''}},data.xScale,left+radius,right);
  const options=plan.project.options;
  const pinned=new Set(String(options.labelNames||'').split(',').map(s=>s.trim()).filter(Boolean));
  guides(f,x,y,scale);
  const points=[];
  for(const [i,s] of data.series.entries()){
    const now=point(s,time);
    if(!now) continue;
    const [u,v,z]=now;
    const r=(log?(pinned.has(s.name)?6:phone?2.3:3.7):radius)*Math.sqrt(z/data.maxArea)*grow;
    const px=x(u),py=plot(v);
    const value=log?'$'+Math.round(u).toLocaleString('en-US')+' · '+v.toFixed(1)+' years':
      f.format(u,a.name.includes('%')?'%':'',a.digits)+' · '+f.format(v,data.unit,b.digits);
    const trail=[];
    const marked=i===f.focus||pinned.has(s.name);
    // Small comparisons retain the recent path of each series. Dense
    // clouds show only selected trails unless all connections are requested.
    if(options.connect||marked||data.series.length<=5){
      for(let j=options.connect||log?0:Math.max(0,Math.floor(time)-4);j<time;j++){
        const p=s.points[j];
        if(p) trail.push([x(p[0]),plot(p[1])]);
        else trail.length=0;
      }
      if(trail.length) f.shape([...trail,[px,py]],marked?c.blue:c.quiet,1.6,.72,null,{role:'trail'});
    }
    points.push({x:px,y:py,r,name:s.name,value,v,i});
    f.target(px,py,i,s.name,value,{sourceRow:s.rows[Math.floor(time)]});
  }
  const largest=points.slice().sort((a,b)=>b.r-a.r);
  const focus=f.state.focus??(plan.project.options.highlight?f.focus:largest[0]?.i);
  function priority(p){
    if(pinned.has(p.name)) return 3;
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
  if(log&&time===f.end&&aPoint){
    const s=data.series[aPoint.i];
    const years=options.markYears||[];
    const size=phone?12:15;
    for(const [i,year] of years.entries()){
      const first=year-(i?4:0);
      const start=data.years.indexOf(first);
      const window=s.points.slice(start,start+5);
      if(start<0||window.length!==5||window.some(p=>!p)) continue;
      const mean=k=>window.reduce((n,p)=>n+p[k],0)/5;
      const px=x(mean(0)),py=y(mean(1));
      const tx=clamp(px+(i?-35:28),left,f.right-size*10);
      const ty=i?f.top-26:Math.min(f.bottom-36,py+34);
      f.line(px,py,tx+6,ty,c.blue,1);
      f.dot(px,py,4,c.blue,1,{role:'year-dot'});
      f.text(first+'–'+String(first+4).slice(-2)+' · '+mean(1).toFixed(2),tx,ty,size,c.blue,'start',{halo:4,mono:true,role:'value'});
      f.text('$'+Math.round(mean(0)).toLocaleString('en-US'),tx,ty+size+4,size,c.ink,'start',{halo:4,mono:true,role:'income'});
    }
    f.text(s.name,left+4,f.top-25,phone?13:16,c.ink,'start',{halo:4,role:'name'});
    return;
  }
  const labels=[];
  const rules=scale.ticks.map(y);
  if(grow<.6) return;
  for(const p of largest.sort((a,b)=>priority(b)-priority(a))){
    if(log&&!priority(p)) continue;
    if(!priority(p)&&labels.length>=(phone?6:11)) break;
    const lit=priority(p)>0;
    const value=compare?f.format(p.v,data.unit,b.digits):p.value;
    const names=wrap(p.name,(right-left)*.85,size);
    const w=Math.max(...names.map(name=>width(name,size)),lit?width(value,valueSize,true):0);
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
    let chosen,backup;
    for(const [u,v] of spots){
      if(u<left||u+w>f.right||v<f.top||v+h>f.bottom) continue;
      if(points.some(q=>q.x+q.r>u-2&&q.x-q.r<u+w+2&&q.y+q.r>v-2&&q.y-q.r<v+h+2)) continue;
      if(labels.some(q=>q.x+q.w>u-4&&q.x<u+w+4&&q.y+q.h>v-3&&q.y<v+h+3)) continue;
      backup??=[u,v];
      if(rules.some(y=>y>v-4&&y<v+h+4)) continue;
      chosen=[u,v];
      break;
    }
    chosen??=backup;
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
    if(lit) f.text(value,tx,ty+h-9,valueSize,c.blue,'start',{mono:true,halo:4,role:'value'});
  }
}
