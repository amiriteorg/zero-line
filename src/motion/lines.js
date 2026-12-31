import {guides} from './guides.js';
import {at,mix} from './data.js';
import {distribute,width,wrap} from './scene.js';
import {grid,ink} from './axes.js';
import {room,ticks} from './layout.js';

function paths(f,i,x,y,base,small=false){
  const {data,c,end,time,focus,grow}=f;
  const s=data.series[i];
  const lit=focus===i;
  const now=end?time:s.values.length-1;
  const amount=at(s.values,now);
  const stroke=ink(f,i);
  const active=f.state.focus==null;
  const shade=data.kind==='area'||lit&&!small;
  const current=[],future=[];
  function flush(){
    if(future.length>1) f.shape(future.splice(0),stroke,1,.14);
    else future.length=0;
    if(current.length===0) return;
    if(shade&&current.length>1){
      const shape=[...current,[current.at(-1)[0],base],[current[0][0],base]];
      f.shape(shape,null,0,lit?.35:.07,stroke,{fade:[0,f.top,0,base]});
    }
    if(data.kind==='area'&&lit){
      for(let j=1;j<=30;j++){
        const contour=current.map(([a,b])=>[a,mix(b,base,j/31)]);
        f.shape(contour,stroke,.8,.42*(1-j/32));
      }
    }
    if(current.length===1) f.dot(...current[0],2.5,stroke);
    f.shape(current.splice(0),stroke,lit?2.7:small?1.6:1.35,lit?1:active?.77:.26,null,{role:'series',record:[i]});
  }
  for(const [j,v] of s.values.entries()){
    if(v==null){
      if(!f.plan.project.options.join) flush();
      continue;
    }
    const p=[x(j),y(v)];
    if(j<=now) current.push(p);
    if(j>=now) future.push(p);
    if(j===Math.floor(now)&&now>j&&amount!=null){
      const point=[x(now),y(amount)];
      current.push(point);
      future.push(point);
    }
    const last=s.values[j-1];
    const segment=Number.isFinite(last)?[x(j-1),y(last)]:null;
    f.target(...p,i,s.name,v,{time:end?j:undefined,segment,observation:data.order?.[j]});
  }
  flush();
  let last=Math.floor(now);
  if(amount==null) while(last>=0&&s.values[last]==null) last--;
  if(last<0) return;
  const px=x(amount==null?last:now),py=y(amount??s.values[last]);
  if(grow>.1) f.dot(px,py,lit?4.7:2.4,stroke);
  if(amount!=null) f.target(px,py,i,s.name,amount);
  return {i,name:s.name,value:f.format(amount),ideal:py,px,stroke,lit};
}

export function lines(f){
  const {c,data,plan,phone,grow}=f;
  const space=phone?Math.min(108,f.w*.29):Math.min(210,f.w*.22);
  const annotate=guides(f);
  const gap=phone?7:9;
  const labels=data.series.map((s,i)=>{
    const lit=f.focus===i;
    const size=lit?phone?14:18:phone?12:14;
    const names=wrap(s.name,space-14,size);
    return {size,names,height:names.length*(size+3)+(lit?21:0)};
  });
  room(f,Math.max(145,labels.reduce((h,r)=>h+r.height+gap,0)));
  f.right-=space;
  const {left,y}=grid(f,plan.scale);
  annotate(left,y);
  f.baseline=left;
  const x=j=>mix(left,f.right,at(data.positions,j)??0);
  const position=v=>mix(y(0),y(v),grow);
  const rows=[];
  const order=plan.order.filter(i=>i!==f.focus).concat(f.focus);
  for(const i of order){
    const row=paths(f,i,x,position,y(0));
    if(!row) continue;
    rows.push({...row,...labels[i]});
  }
  rows.sort((a,b)=>a.ideal-b.ideal);
  distribute(rows,f.top,f.bottom,gap);
  if(grow>.36) for(const row of rows){
    const {size,lit,stroke,px,ideal,i}=row;
    const start=f.right+14;
    const top=row.y-row.height/2+size/2+1;
    f.line(px+3,ideal,start-4,row.y,stroke,1,.8);
    row.names.forEach((s,j)=>f.text(s,start,top+j*(size+3),size,lit?c.ink:c.quiet,'start',
      {halo:4,weight:lit?620:490,role:'name',record:[i]}));
    if(lit) f.text(row.value,start,row.y+row.height/2-9,phone?13:15,c.blue,'start',{mono:true,halo:4,role:'value'});
    f.target(start+(space-14)/2,row.y,i,row.name,row.value,{span:(space-14)/2,half:row.height/2});
  }
  ticks(f,data.labels,x,String);
}

export function small(f){
  const {phone,c,data,plan,grow}=f;
  const cols=phone?2:Math.min(4,Math.max(2,Math.floor(f.w/245)));
  const first=0;
  const count=data.series.length;

  const span=(f.right-f.left)/cols;
  const size=phone?13:16;
  const names=data.series.map(r=>wrap(r.name,span-(phone?18:32),size));
  const depth=(Math.max(...names.map(a=>a.length))-1)*(size+3);
  room(f,Math.ceil(count/cols)*(130+depth));
  const h=(f.bottom-f.top)/Math.ceil(count/cols);
  for(let k=0;k<count;k++){
    const i=first+k;
    const left=f.left+span*(k%cols);
    const right=left+span-(phone?18:32);
    const top=f.top+Math.floor(k/cols)*h;
    const bottom=top+h-19;
    const x=j=>mix(left,right,at(data.positions,j));
    const y=v=>bottom-(v-plan.scale.min)/(plan.scale.max-plan.scale.min)*(h-70-depth)*grow;
    const row=paths(f,i,x,y,y(0),true);
    f.line(left,y(0),right,y(0),c.hair);
    names[i].forEach((s,j)=>f.text(s,left,top+8+j*(size+3),size,c.ink,'start',{weight:600,role:'name',record:[i]}));
    if(row) f.text(row.value,left,top+30+depth,13,row.lit?c.blue:c.quiet,'start',{mono:true,role:'value'});
    if(k>=count-cols){
      f.text(data.labels[0],left,bottom+39,11,c.quiet,'start',{mono:true});
      f.text(data.labels.at(-1),right,bottom+39,11,c.quiet,'end',{mono:true});
    }
  }
}
