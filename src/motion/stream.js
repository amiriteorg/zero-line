import {at,mix} from './data.js';
import {color,curve,distribute,width,wrap,yearX} from './scene.js';
import {ticks} from './layout.js';

// At a settled scale the full contours are fixed. Scrubbing only changes
// how much is exposed and the end segment between observations.
const stored=new WeakMap();
function contours(f,mode){
  if(f.grow!==1||!Number.isInteger(mode)) return [];
  const key=[f.left,f.right,f.top,f.bottom].join();
  let view=stored.get(f.plan);
  if(view?.key!==key){
    view={key,modes:[[],[],[]]};
    stored.set(f.plan,view);
  }
  return view.modes[mode];
}

const modes=['Amount','Share','Stream'];
function switcher(f,mode){
  const w=f.phone?82:96;
  const x=f.phone?f.pad:f.w-f.pad-w*3;
  const y=f.top-(f.phone?2:14);
  for(const [i,name] of modes.entries()){
    const left=x+i*w;
    const on=i===Math.round(mode);
    f.text(name,left+w/2,y,13,on?f.c.ink:f.c.quiet,'middle',{weight:on?620:460});
    if(on) f.line(left+12,y+15,left+w-12,y+15,f.c.blue,2);
    f.control('mode'+i,left,y-20,w,40,name);
  }
  f.top=y+40;
}

export function stream(f){
  const {c,plan,data,time,phone,grow,bottom}=f;
  const mode=f.state.mode??0;
  if(!f.state.still) switcher(f,mode);
  const height=bottom-f.top;
  const inside=f.state.story&&data.series.length===2&&data.series.every(s=>width(s.name,16)<(f.right-f.left)*.4);
  const limit=inside?0:phone?Math.min(112,f.w*.29):Math.min(225,f.w*.26);
  f.right-=limit;
  const x=i=>yearX(f,i);
  const y=v=>bottom-v*height*grow;
  const max=Math.max(...data.totals);
  const layout=t=>{
    const total=at(data.totals,t);
    const normalized=total/max;
    const span=mode<=1?mix(normalized,1,mode):mix(1,.95*normalized,mode-1);
    let offset=mode<=1?0:(1-span)*.5;
    return plan.energy.map(i=>{
      const value=at(data.series[i].values,t);
      const lo=offset;
      offset+=span*value/total;
      return {lo,hi:offset,value};
    });
  };
  const cache=contours(f,mode);
  const slices=data.years.map((_,j)=>layout(j));
  const now=layout(time);
  const rows=[];
  const selected=f.state.focus;
  for(const [k,i] of plan.energy.entries()){
    const {name}=data.series[i];
    const ink=color(c,name,i,f.focus);
    const {lo,hi,value}=now[k];
    const opacity=selected==null||i===selected?1:.27;
    const steps=Math.max(2,Math.round(height*Math.max(...slices.map(s=>s[k].hi-s[k].lo))/(phone?5.4:5)));
    const layerCache=cache[k]??=[];
    for(let n=0;n<=steps;n++){
      const point=(layer,j)=>[x(j),y(mix(layer.lo,layer.hi,n/steps))];
      const contour=layerCache[n]??=curve(slices.map((s,j)=>point(s[k],j)));
      const edge=n===0||n===steps;
      // The completed part and its faint continuation share all the
      // curved segments except the one currently being drawn.
      if(time<f.end) f.shape(contour,ink,1,opacity*.18,null,{fixed:grow===1&&Number.isInteger(mode)});
      const last=Math.floor(time);
      const past=contour.slice(0,last+1);
      if(f.between){
        const [u,v]=point(now[k],time);
        const previous=contour[last];
        const mid=(previous.at(-2)+u)*.5;
        past.push([mid,previous.at(-1),mid,v,u,v]);
      }
      f.shape(past,ink,edge?1.55:1,opacity*(edge?1:.78),null,
        edge?{role:'boundary',record:[i,n===0?'lower':'upper',value]}:{});
    }
    for(const [j,slice] of slices.entries()){
      const layer=slice[k];
      const half=(y(layer.lo)-y(layer.hi))/2;
      if(half>0) f.target(x(j),y(layer.lo)-half,i,name,layer.value,{time:j,half});
    }
    if(y(lo)-y(hi)<1) continue;
    const label=mode>.5&&mode<1.5?f.format(value/at(data.totals,time)*100,'%',1):f.format(value);
    const size=phone?(f.state.inset?13:12):14;
    if(inside){
      const labelX=f.left+10;
      const band=slices[0][k];
      const labelY=y((band.lo+band.hi)/2);
      f.text(name,labelX,labelY-9,size+2,c.ink,'start',{halo:6,weight:600});
      if(!f.between) f.text(f.format(slices[0][k].value),labelX,labelY+11,size,c.ink,'start',{halo:5,mono:true});
      const here=x(time);
      if(!f.between&&here>f.left+165) f.text(label,here-9,y((lo+hi)/2),size+1,c.ink,'end',{halo:5,mono:true});
      continue;
    }
    const lines=wrap(name,limit-16,size);
    const separate=phone||width(name,size)+width(label,13,true)>limit-32;
    const depth=lines.length*(size+3)+(separate?17:0);
    rows.push({i,lines,depth,label,separate,ink,size,ideal:y((lo+hi)/2),height:depth});
  }
  f.line(x(time),f.top,x(time),bottom,c.quiet,1);
  const list=rows.reverse();
  const gap=phone?6:8;
  while(list.reduce((t,r)=>t+r.height+gap,0)>height&&list.length>1){
    const skip=list.findLastIndex(r=>r.i!==f.focus);
    list.splice(skip,1);
  }
  distribute(list,f.top,bottom,gap);
  for(const row of list){
    const {ink,i,size,label,lines,separate}=row;
    const start=x(time)+13;
    const top=row.y-row.depth/2+size/2+1;
    const active=selected==null||i===selected;
    const foreground=active?c.ink:c.quiet;
    f.line(x(time),row.ideal,start-7,row.y,ink,1,active?.65:.18);
    f.dot(x(time),row.ideal,active?3:2,ink);
    f.line(start-5,row.y-6,start-5,row.y+6,ink,2.5);
    lines.forEach((s,j)=>f.text(s,start,top+j*(size+3),size,foreground,'start',{weight:570,halo:4}));
    f.text(label,separate?start:x(time)+limit,separate?row.y+row.depth/2-8:row.y,
      phone?11:13,active?c.ink:c.quiet,separate?'start':'end',{mono:true,role:'value',halo:4});
    f.target(start,row.y,i,data.series[i].name,label);
  }
  ticks(f,data.years,x,String);
}
