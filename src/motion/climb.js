import {at} from './data.js';
import {curve,width,yearX} from './scene.js';
import {callout,ticks} from './layout.js';

export function climb(f){
  const {data,plan,c,top,bottom,phone,time,grow,focus}=f;
  const {order,max}=plan;
  const n=order.length;
  const room=bottom-top;
  const lift=room*(n<4?.82:.74);
  let step=room/Math.max(1,n-1);
  for(let k=0;k<n-1;k++){
    const peak=Math.max(0,...data.series[order[k]].values);
    step=Math.min(step,(room-peak/max*lift)/(n-1-k));
  }
  if(!phone) f.right-=Math.min(175,f.w*.19);
  const x=i=>yearX(f,i);
  const offset=k=>bottom-(n-1-k)*step*grow;
  const names=[];
  const front=[];
  let active;
  for(const [k,i] of order.entries()){
    const s=data.series[i];
    const base=offset(k);
    const y=v=>base-v/max*lift*grow;
    const current=at(s.values,time);
    const path=[],future=[];
    function flush(){
      if(path.length){
        const edge=curve(path);
        const area=[...edge,[path.at(-1)[0],base],[path[0][0],base]];
        f.shape(area,null,0,1,c.page);
        if(i===focus) front.push(edge);
        f.shape(edge,i===focus?c.blue:c.ink,i===focus?2.45:1,i===focus?1:.53,
          null,{role:'ridge',record:[i,base,limit]});
      }
      path.length=0;
    }
    const limit=lift*grow/max;
    for(const [j,v] of s.values.entries()){
      if(v===null){
        flush();
        if(future.length) f.shape(curve(future),c.ink,1,.12);
        future.length=0;
        continue;
      }
      const point=[x(j),y(v)];
      f.target(point[0],point[1],i,s.name,v,{time:j});
      if(j<=time) path.push(point);
      if(j>=time) future.push(point);
      if(j===Math.floor(time)&&time!==j&&current!==null){
        const tip=[x(time),y(current)];
        path.push(tip);
        future.push(tip);
      }
    }
    if(future.length) f.shape(curve(future),c.ink,1,.14);
    flush();
    if(!phone&&grow>.98&&i!==focus&&width(s.name,13)<f.w-f.pad-f.right-16){
      names.push({name:s.name,y:y(s.values.at(-1)??0)});
    }
    if(current!==null){
      const py=y(current);
      f.target(x(time),py,i,s.name,current);
      if(i===focus) active={x:x(time),y:py,name:s.name,value:current};
    }
  }
  const docked=active&&!phone&&grow>.98&&!f.state.playing&&time===f.end&&width(active.name,16)<f.w-f.pad-f.right-18;
  let last=-Infinity;
  for(const {name,y} of names.sort((a,b)=>a.y-b.y)){
    if(y-last<19||docked&&y>active.y-28&&y<active.y+31) continue;
    f.line(f.right+2,y,f.right+11,y,c.quiet,1,.6);
    f.text(name,f.right+16,y,13,c.quiet);
    last=y;
  }
  for(const edge of front){
    const base=offset(order.indexOf(focus));
    const area=[...edge,[edge.at(-1).at(-2),base],[edge[0][0],base]];
    f.shape(area,null,0,.6,c.blue,{fade:[0,base-lift,0,base]});
    f.shape(edge,c.blue,2.4);
  }
  if(active&&grow<=.4&&f.state.carry&&!f.state.origin) f.dot(active.x,active.y,4,c.blue);
  if(active&&grow>.4){
    f.dot(active.x,active.y,9,c.blue,.32);
    f.dot(active.x,active.y,4,c.ink);
    if(docked){
      f.text(active.name,f.right+16,active.y-10,16,c.ink,'start',{weight:640});
      f.text(f.format(active.value),f.right+16,active.y+11,14,c.blue,'start',{mono:true,role:'value'});
    }else callout(f,active.x,active.y,active.name,active.value);
  }
  ticks(f,data.years,x,String);
}
