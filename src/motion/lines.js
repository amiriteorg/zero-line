import {panelName} from '../suggest.js';
import {guides} from './guides.js';
import {at,mix} from './data.js';
import {distribute,width,wrap} from './scene.js';
import {grid,ink} from './axes.js';
import {amountWidth} from './format.js';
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
  if(grow>.1) f.dot(px,py,lit?4.7:2.4,stroke,1,{role:'endpoint',record:[i]});
  if(amount!=null) f.target(px,py,i,s.name,amount);
  return {i,name:s.name,value:f.format(amount,s.unit,s.digits,false,s.format??null),ideal:py,px,stroke,lit};
}

function hairline(f){
  f.noBaseline=true;
  const s=f.data.series[0];
  const values=s.values;
  const high=Math.max(...values);
  const low=Math.min(...values);
  const line=[];
  const j=values.indexOf(high);
  for(const [i,v] of values.entries()){
    if(i>f.grow*(values.length-1)) break;
    const x=mix(f.left,f.right,i/(values.length-1));
    const y=mix(f.bottom,f.top+22,(v-low)/(high-low||1));
    line.push([x,y]);
    f.target(x,y,0,s.name,v,{sourceRow:i});
  }
  f.shape(line,f.c.blue,1.7,1,null,{role:'hairline'});
  const annual=f.plan.project.options.annual;
  if(annual){
    const labels=f.data.labels;
    const size=f.phone?12:16;
    const year=i=>String(labels[i]).slice(0,4);
    const i=labels.findIndex((_,i)=>+year(i)===annual.year);
    if(i>=0&&line[i]){
      const x=line[Math.min(i+6,line.length-1)][0];
      const y=mix(f.bottom,f.top+22,(annual.mean-low)/(high-low||1));
      f.dot(x,y,5,f.c.blue,1,{role:'annual'});
      f.text(annual.year+' · '+annual.mean.toFixed(2)+' ppm',x-18,y-14,size,f.c.ink,'end',{mono:true,halo:4});
    }
    f.text(year(0),f.left,f.bottom+19,size,f.c.quiet);
    f.text(year(values.length-1),f.right,f.bottom+19,size,f.c.quiet,'end');
    return;
  }
  if(line[j]){
    f.dot(...line[j],4,f.c.blue,1,{role:'peak'});
    f.text(f.format(high),line[j][0],line[j][1]-16,13,f.c.ink,'middle',{mono:true});
  }
  f.text('January',f.left,f.bottom+16,12,f.c.quiet);
  f.text('December',f.right,f.bottom+16,12,f.c.quiet,'end');
}
export function lines(f){
  if(f.plan.project.options.thin&&f.data.series.length===1) return hairline(f);
  const {c,data,plan,phone,grow}=f;
  // Reserve the widest endpoint, so neither the plot nor the label moves
  // sideways when playback reaches a longer number.
  const valueSize=phone?13:15;
  const amount=amountWidth(f,valueSize);
  const widest=Math.max(...data.series.map(s=>width(s.name,phone?14:18)));
  const limit=phone?Math.min(94,f.w*.29-14):Math.min(196,f.w*.22-14);
  const space=14+Math.max(amount,Math.min(limit,widest));
  const annotate=guides(f);
  const gap=phone?(f.state.inset&&data.series.length>5?3:7):9;
  const labels=data.series.map((s,i)=>{
    const lit=f.focus===i;
    const size=lit?phone?14:18:phone?(f.state.inset?13:12):14;
    const showYear=lit&&plan.project.options.markYears&&f.time===f.end&&f.end;
    const names=wrap(showYear?String(data.years.at(-1)):s.name,space-14,size);
    return {size,names,height:names.length*(size+3)+(lit?21:0)};
  });
  room(f,Math.max(145,labels.reduce((h,r)=>h+r.height+gap,0)));
  f.right-=space;
  const millions=phone&&!data.unit&&plan.scale.ticks.every(t=>t%1e6===0);
  const label=v=>millions&&v?f.tick(v/1e6,'M'):f.tick(v);
  const {left,y}=grid(f,plan.scale,f.right,label);
  annotate(left,y);
  f.baseline=left;
  f.baselineEnd=f.right;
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
    // Keep an unbroken ground under labels that move across future years.
    // Only the space outside the time axis may contain a leader.
    const start=x(f.end?f.time:data.positions.length-1)+14;
    const top=row.y-row.height/2+size/2+1;
    if(start-14<f.right){
      const span=Math.max(...row.names.map(s=>width(s,size)),lit?width(row.value,valueSize,true):0);
      f.rect(start-5,row.y-row.height/2-2,span+8,row.height+4,c.page);
    }else if(px>=f.right&&Math.abs(ideal-row.y)>4){
      f.line(px+3,ideal,start-4,row.y,stroke,1,.8);
    }
    row.names.forEach((s,j)=>f.text(s,start,top+j*(size+3),size,lit?c.ink:c.quiet,'start',
      {halo:4,weight:lit?620:490,role:'name',record:[i]}));
    if(lit) f.text(row.value,start,row.y+row.height/2-9,valueSize,c.blue,'start',{mono:true,halo:4,role:'value'});
    f.target(start+(space-14)/2,row.y,i,row.name,row.value,{span:(space-14)/2,half:row.height/2});
  }
  ticks(f,data.labels,x,String);
}

// Each panel uses a fixed domain over all its observations. Grow the
// stroke from zero while the tick positions stay still during playback.
function separatePanels(f){
  const {c,data,grow}=f;
  const size=f.phone?14:16;
  const gap=32;
  const available=f.right-f.left;
  const cols=Math.min(data.series.length,Math.max(1,Math.floor((available+gap)/270)));
  const span=(available+gap)/cols;
  const names=data.series.map(s=>wrap(panelName(s.name,s.unit),span-gap,size));
  const heading=Math.max(...names.map(a=>a.length))*(size+4);
  const rows=Math.ceil(data.series.length/cols);
  room(f,rows*(heading+196));
  const h=(f.bottom-f.top)/rows;
  f.noBaseline=true;
  for(const [i,s] of data.series.entries()){
    const x0=f.left+(i%cols)*span;
    const start=f.top+Math.floor(i/cols)*h;
    const top=start+heading+42;
    const bottom=start+h-35;
    const {min,max,ticks}=s.scale;
    const label=v=>f.tick(v,'');
    const left=x0+Math.max(...ticks.map(v=>width(label(v),12,true)))+10;
    const right=x0+span-gap;
    const x=j=>mix(left,right,at(data.positions,j));
    const y=v=>mix(bottom,top,(v-min)/(max-min));
    for(const v of ticks){
      const zero=v===0;
      f.line(left,y(v),right,y(v),zero?c.quiet:c.hair,zero?1.2:1,1,{role:'grid'});
      f.text(label(v),left-9,y(v),12,c.quiet,'end',{mono:true,role:'axis',record:[i]});
    }
    const row=paths(f,i,x,v=>mix(y(0),y(v),grow),y(0),true);
    names[i].forEach((name,j)=>f.text(name,x0,start+8+j*(size+4),size,c.ink,'start',{weight:600,role:'name',record:[i]}));
    if(row) f.text(row.value,x0,start+heading+11,14,row.stroke,'start',{mono:true,role:'value'});
    const first=data.labels[0];
    const last=data.labels.at(-1);
    f.text(first,left,bottom+20,11,c.quiet,'start',{mono:true});
    if(first!==last){
      const space=width(first,11,true)+width(last,11,true)+6;
      f.text(last,right,bottom+(right-left<space?35:20),11,c.quiet,'end',{mono:true});
    }
  }
}

export function small(f){
  if(f.data.independent) return separatePanels(f);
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
