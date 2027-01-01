import {clamp,mix} from './data.js';
import {width,wrap} from './scene.js';

export function ink(f,i){
  const o=f.plan.project.options;
  const index=f.data.series[i]?.column??i+1;
  return o.colors?.[index]||(i===f.focus?o.theme?.accent||f.c.blue:f.c.quiet);
}

export function short(name,space,size){
  const lines=wrap(name,space,size);
  if(lines.length<=1) return lines[0]||'—';
  let s=lines[0];
  while(s.length&&width(s+'…',size)>space) s=s.slice(0,-1);
  return s+'…';
}

export function position(scale,a,b){
  return value=>mix(a,b,(value-scale.min)/(scale.max-scale.min));
}

export function grid(f,scale,right=f.right,format=v=>f.tick(v,f.data.unit)){
  const size=f.phone&&!f.state.story?11:f.state.story&&!f.phone&&f.plan.project.options.logIncome?14:12;
  const left=f.left+Math.max(...scale.ticks.map(v=>width(format(v),size,true)))+10;
  const y=position(scale,f.bottom,f.top);
  for(const v of scale.ticks){
    f.line(left,y(v),right,y(v),v===0?f.c.quiet:f.c.hair,v===0?1.2:1,1,{role:'grid'});
    f.text(format(v),left-10,y(v),size,f.c.quiet,'end',{mono:true,role:'axis'});
  }
  return {left,y};
}

export function page(f,count,capacity,offset=0){
  const pages=Math.ceil(count/capacity);
  if(pages<2) return 0;
  const current=clamp(f.state.page||0,0,pages-1);
  f.pages=pages;
  const y=f.top+8+offset;
  f.text((current*capacity+1)+'–'+Math.min(count,(current+1)*capacity)+' of '+count,f.left,y,12,f.c.quiet,'start',{mono:true});
  if(!f.state.still) for(const [i,id] of ['previous','next'].entries()){
    const x=f.right-70+48*i;
    f.text(i?'→':'←',x,y,18,f.c.ink,'middle');
    f.control(id,x-21,y-20,42,40,i?'Next rows':'Previous rows');
  }
  f.top+=38;
  return current*capacity;
}

export function numericLabels(f,scale,left,right){
  const x=position(scale,left,right);
  let edge=f.pad;
  const size=f.phone&&!f.state.story?11:12;
  for(const value of scale.ticks){
    const s=f.tick(value,f.data.unit);
    const half=width(s,size,true)/2;
    const center=x(value);
    const align=center-half<f.pad?'start':center+half>f.w-f.pad?'end':'middle';
    const start=center-(align==='end'?2:align==='middle'?1:0)*half;
    if(start<edge) continue;
    f.text(s,center,f.bottom+21,size,f.c.quiet,align,{mono:true,role:'axis'});
    edge=start+2*half+7;
  }
}
