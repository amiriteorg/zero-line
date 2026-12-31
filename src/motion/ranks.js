import {at,clamp,mix} from './data.js';
import {width} from './scene.js';
import {ink,numericLabels,page,position,short} from './axes.js';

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
  const sorted=ranked.sort((a,b)=>compare?final(b)-b.from-(final(a)-a.from):paired?final(b)-final(a):b.v-a.v);
  for(const [k,row] of sorted.entries()) row.rank=k;
  if(end&&!compare&&!paired&&!Number.isInteger(time)&&ranked.length<=300){
    const j=Math.floor(time);
    const t=time-j;
    for(const [k,p] of ranked.entries()){
      for(let m=k+1;m<ranked.length;m++){
        const q=ranked[m];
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
  const pair=data.kind==='grouped';
  const change=['arrows','dots'].includes(data.kind);
  const list=rows(f);
  const size=phone?12:14;
  const capacity=Math.max(1,Math.floor((f.bottom-f.top-6)/(pair?28:phone?20:19)));
  const start=page(f,list.length,capacity);
  const visible=list.slice(start,start+capacity);
  if(!visible.length) return;
  const pitch=Math.min(phone?75:81,(f.bottom-f.top)/visible.length);
  const labelSize=Math.min(phone?14:18,Math.max(size,Math.floor(pitch*.56)));
  const names=Math.min((f.right-f.left)*.32,Math.max(...list.map(r=>width(r.name,labelSize)))+6);
  const numbers=Math.max(...plan.scale.ticks.map(v=>width(f.format(v),size,true)))+10;
  const left=f.left+names+12;
  const right=f.right-numbers-(change?9:0);
  const x=position(plan.scale,left,right);
  const zero=x(0);
  const middle=i=>f.top+(i-start+.5)*pitch;
  const floor=f.bottom=f.top+pitch*visible.length;
  const thick=Math.min(19,pitch*(pair?.23:.53));
  for(const v of plan.scale.ticks) f.line(x(v),f.top,x(v),floor,v===0?c.quiet:c.hair);
  const crowded=new Set();
  const drawn=[];
  for(const row of visible.slice().sort((a,b)=>Number(b.i===f.focus)-Number(a.i===f.focus))){
    const y=middle(row.rank);
    if(drawn.some(other=>Math.abs(other-y)<labelSize+4)) crowded.add(row.i);
    else drawn.push(y);
  }
  for(const row of visible.slice().sort((a,b)=>Number(a.i===f.focus)-Number(b.i===f.focus))){
    const {i,name,v,from}=row;
    const y=middle(row.rank);
    const selected=i===f.focus;
    const muted=f.state.focus!=null&&!selected;
    const stroke=ink(f,i);
    const to=mix(zero,x(v),grow);
    const first=mix(zero,x(from),grow);
    const alpha=muted?.27:selected?1:.7;
    const mark={role:data.kind,record:[i]};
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
    f.text(short(name,names,labelSize),f.left,y,labelSize,selected?c.ink:muted?c.quiet:c.ink,'start',{weight:selected?650:470,role:'name',record:[i]});
    const tip=!change&&!pair&&v>=0;
    f.text(f.format(v),tip?to+9:f.right,y,size,selected?c.blue:c.quiet,tip?'start':'end',{mono:true,role:'value',record:[i],halo:3});
    f.target(f.left+names/2,y,i,name,v,{span:names/2,half:pitch*.35});
    if((change||pair)&&selected&&Math.abs(to-first)>70){
      const label=f.format(from);
      const half=width(label,11,true)/2;
      if(first+2*half+10<to) f.text(label,first+8,y,11,c.ink,'start',{mono:true,halo:3});
    }
  }
  numericLabels(f,plan.scale,left,right);
}
