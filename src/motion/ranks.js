import {pairedCloud} from './cloud.js';
import {lastGroup} from '../order.js';
import {whisker} from '../display.js';
import {at,clamp,mix} from './data.js';
import {width,wrap} from './scene.js';
import {amountWidth} from './format.js';
import {room} from './layout.js';
import {ink,numericLabels,position,short} from './axes.js';

function rows(f){
  const {data,time,end}=f;
  const paired=data.kind==='grouped';
  const compare=['arrows','dots'].includes(data.kind);
  const ranked=data.series.map((s,i)=>{
    const from=s.values[0];
    const v=end?at(s.values,time):s.values.at(-1);
    return {i,name:s.name,from,v,rank:0};
  }).filter(r=>r.v!=null&&(!compare&&!paired||r.from!=null));
  // Give an overtaking pair a short interval around their actual crossing.
  // Position is a pure function of the selected time, also when scrubbing back.
  const final=r=>data.series[r.i].values.at(-1)??r.v;
  const group=(a,b)=>compare?0:lastGroup(data.series[a.i],data.series[b.i]);
  const sorted=data.chronological?ranked:ranked.sort((a,b)=>{
    if(compare) return final(b)-b.from-(final(a)-a.from);
    return group(a,b)||(paired?final(b)-final(a):b.v-a.v);
  });
  for(const [k,row] of sorted.entries()) row.rank=k;
  if(!data.chronological&&end&&!compare&&!paired&&!Number.isInteger(time)&&ranked.length<=300){
    const j=Math.floor(time);
    const t=time-j;
    for(const [k,p] of ranked.entries()){
      for(let m=k+1;m<ranked.length;m++){
        const q=ranked[m];
        if(group(p,q)) continue;
        const diff=year=>data.series[p.i].values[year]-data.series[q.i].values[year];
        const a=diff(j),b=diff(j+1);
        if(a*b>=0) continue;
        const crossing=a/(a-b);
        const u=clamp(1-Math.abs(t-crossing)/Math.min(.18,crossing,1-crossing));
        const shift=u*u*(3-2*u)/2;
        p.rank+=shift;
        q.rank-=shift;
      }
    }
  }
  return sorted;
}

export function ranks(f){
  const {data,phone,c,plan,grow}=f;
  if(data.kind==='dots'&&plan.project.options.pairedCloud&&f.end===1) return pairedCloud(f);
  const pair=data.kind==='grouped';
  const change=['arrows','dots'].includes(data.kind);
  const list=rows(f);
  const compact=f.state.dense&&data.kind==='bars'&&list.length>10;
  const portrait=f.state.inset&&f.h>f.w&&list.length<=4;
  const size=portrait?16:phone?12:14;
  const visible=list;
  if(!visible.length) return;
  const labelSize=portrait?18:phone?13:visible.length>20?14:17;
  const widest=Math.max(...data.series.map(r=>width(r.name,labelSize)))+6;
  const labelFor=(i,v)=>f.format(v,data.series[i].unit,data.series[i].digits,false,data.series[i].format);
  const average=data.averages&&at(data.averages,f.time);
  const guide=average??data.benchmark;
  const leaders=data.kind==='bars'&&plan.project.options.topGap;
  const count=leaders&&list.length>=leaders&&!data.chronological?leaders:0;
  if(count&&grow===1&&!f.between){
    const gap=f.format(list[0].v-list[count-1].v);
    f.text('Top '+count+'  ·  Gap '+gap,f.left,f.top,phone?14:17,c.ink,'start',{role:'gap',weight:600});
    f.top+=28;
  }
  if(Number.isFinite(guide)) f.top+=30;
  const numbers=amountWidth(f,size)+12;
  // Long amounts can squeeze an arrow to a few pixels on a phone.
  // Place its labels above and below their dots, leaving the full axis.
  const stacked=change&&2*numbers>(f.right-f.left)*.6;
  const before=stacked?5:change||pair?numbers:0;
  const above=!compact&&(stacked||f.w<=340||widest+numbers+before>(f.right-f.left)*.65);
  const names=above?f.right-f.left:compact?Math.min(widest,(f.right-f.left)*.38):widest;
  const lines=data.series.map(r=>compact?[short(r.name,names,labelSize)]:wrap(r.name,names,labelSize));
  const offset=above?Math.max(...lines.map(a=>a.length))*(labelSize+4)+5:0;
  const minimum=offset+(stacked?2*size+40:pair?37:change?26:24);
  if(!compact) room(f,minimum*visible.length+4);
  const extra=compact&&count?Math.max(0,minimum-(f.bottom-f.top)/visible.length):0;
  const pitch=Math.min(Math.max(portrait?280:155,minimum),(f.bottom-f.top-count*extra)/visible.length);
  if(portrait) f.top+=(f.bottom-f.top-pitch*visible.length)/2;
  const left=f.left+(above?0:names+12)+before;
  const right=stacked?f.right-5:f.right-numbers-(change?9:0);
  const centered=(x,label)=>{
    const half=width(label,size,true)/2;
    return Math.max(f.left+half,Math.min(f.right-half,x));
  };
  const x=position(plan.scale,left,right);
  const zero=x(0);
  const middle=i=>f.top+(i+.5)*pitch+Math.min(i+.5,count)*extra+offset/2;
  const floor=f.bottom=f.top+pitch*visible.length+count*extra;
  const thick=Math.min(portrait?58:35,(pitch-offset)*(pair?.23:.48));
  for(const v of plan.scale.ticks){
    const rule=(a,b)=>f.line(x(v),a,x(v),b,v===0?c.quiet:c.hair,1,1,{role:'grid'});
    if(above){
      for(let j=0;j<visible.length;j++) rule(f.top+pitch*j+offset,f.top+pitch*(j+1));
    }else rule(f.top,floor);
  }
  if(Number.isFinite(guide)){
    const fixed=plan.project.options.decimals!=null||data.format?.digits!=null||data.digits>0;
    const amount=fixed?f.format(guide):f.tick(Number(guide.toPrecision(6)));
    const label=(average==null?'Target':'Average')+'  '+amount;
    const half=width(label,13)/2;
    const px=x(guide);
    f.line(px,f.top-8,px,floor,c.Solar,1.8,1,{role:'guide'});
    f.text(label,clamp(px,f.left+half,f.right-half),f.top-21,13,c.Solar,'middle',{role:'benchmark',weight:600});
  }
  const crowded=new Set();
  const drawn=[];
  const priority=row=>row.rank<count?2:Number(row.i===f.focus);
  for(const row of visible.slice().sort((a,b)=>priority(b)-priority(a))){
    const y=middle(row.rank);
    if(drawn.some(other=>Math.abs(other-y)<minimum-3)) crowded.add(row.i);
    else drawn.push(y);
  }
  for(const row of visible.slice().sort((a,b)=>Number(a.i===f.focus)-Number(b.i===f.focus))){
    const {i,name,v,from}=row;
    const y=middle(row.rank);
    const selected=i===f.focus;
    const muted=f.state.focus!=null&&!selected;
    const stroke=row.rank<count&&!selected?c.ink:ink(f,i);
    const to=mix(zero,x(v),grow);
    const first=mix(zero,x(from),grow);
    const alpha=muted?.27:selected?1:.7;
    const head={x:to,y,r:Math.max(1.5,Math.min(7,thick/2)),square:!change};
    const mark={role:data.kind,record:[i],head};
    if(change){
      f.line(first,y,to,y,stroke,selected?2.8:1.5,alpha,mark);
      f.dot(first,y,3.8,c.quiet,alpha);
      if(data.kind==='arrows'&&Math.abs(to-first)>8){
        const back=to-6*Math.sign(to-first);
        f.shape([[back,y-4],[to,y],[back,y+4]],stroke,2,alpha);
      }else f.dot(to,y,4.2,stroke,alpha);
    }else{
      const bar=(end,cy,fill,opacity,attrs)=>f.rect(Math.min(zero,end),cy-thick/2,Math.abs(end-zero),thick,fill,opacity,attrs);
      if(pair) bar(first,y-thick*.67,c.quiet,alpha*.65,{role:'before',record:[i]});
      bar(to,pair?y+thick*.67:y,stroke,alpha,mark);
    }
    f.target((zero+to)/2,y,i,name,v,{span:Math.abs(zero-to)/2,half:pitch*.4});
    if(crowded.has(i)) continue;
    const labelY=above?y-(pitch+offset)/2+labelSize/2+3:y;
    lines[i].forEach((line,j)=>f.text(line,f.left,labelY+j*(labelSize+4),labelSize,muted?c.quiet:c.ink,'start',
      {weight:selected?650:470,role:'name',record:[i],halo:above?4:0}));
    f.target(f.left+names/2,labelY,i,name,v,{span:names/2,half:above?offset/2:pitch*.35});
    if(stacked){
      const start=labelFor(i,from);
      const finish=labelFor(i,v);
      f.text(start,centered(first,start),y-size-5,size,c.quiet,'middle',{mono:true,halo:3,role:'start-value'});
      f.text(finish,centered(to,finish),y+size+5,size,selected?c.blue:c.quiet,'middle',{mono:true,halo:3,role:'value',record:[i]});
      continue;
    }
    const interval=data.series[i].interval;
    if(interval) whisker(f,i,y,interval.map(v=>mix(zero,x(v),grow)),true,Math.min(thick*.45,6));
    const tip=!Number.isFinite(guide)&&!interval&&!change&&!pair&&v>=0;
    const falling=change&&first>to;
    const valueX=falling?to-9:tip?to+9:f.right;
    f.text(labelFor(i,v),valueX,y,size,selected?c.blue:c.quiet,tip?'start':'end',{mono:true,role:'value',record:[i],halo:3});
    if(change||pair){
      const label=labelFor(i,from);
      const px=change?first+(falling?9:-9):left-8;
      f.text(label,px,y,size,c.quiet,falling?'start':'end',{mono:true,halo:3,role:'start-value'});
    }
  }
  numericLabels(f,plan.scale,left,right);
}
