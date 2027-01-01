import {whisker} from '../display.js';
import {contrast} from '../audit.js';
import {domain} from '../layout.js';
import {at,clamp,mix} from './data.js';
import {color,width,wrap} from './scene.js';
import {room,ticks} from './layout.js';
import {grid,ink,short} from './axes.js';

function muted(color,page){
  const rgb=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16));
  const bg=rgb(page);
  return '#'+rgb(color).map((v,i)=>Math.round(mix(bg[i],v,.35)).toString(16).padStart(2,'0')).join('');
}

function selected(f){
  const options=f.plan.project.options;
  return f.data.fieldsFromRows?f.data.fields.find(col=>col.name===options.highlight)?.i:options.stackFocus;
}

function key(f,fields){
  const {c,phone}=f;
  const size=phone&&!f.state.inset?11:13;
  let x=f.left;
  const focus=selected(f);
  const limit=phone?10:16;
  const shown=fields.length>limit?fields.slice(0,limit-1):fields;
  for(const [j,col] of shown.entries()){
    const names=wrap(col.name,f.right-f.left-32,size);
    const length=Math.max(...names.map(name=>width(name,size)))+32;
    if(x+length>f.right){
      x=f.left;
      f.top+=23;
    }
    const options=f.plan.project.options;
    const custom=!f.data.fieldsFromRows&&options.colors?.[col.i];
    const stroke=custom||color(c,col.name,col.i,focus);
    f.line(x,f.top,x+12,f.top,stroke,3,!focus||focus===col.i?1:.35);
    names.forEach((name,i)=>f.text(name,x+17,f.top+i*(size+4),size,c.ink));
    f.top+=(names.length-1)*(size+4);
    f.target(x+17,f.top,j,col.name,'',{span:length/2});
    x+=length;
  }
  if(shown.length<fields.length){
    const more='+'+(fields.length-shown.length)+' more';
    if(x+width(more,size)>f.right){
      x=f.left;
      f.top+=23;
    }
    f.text(more,x,f.top,size,c.quiet);
  }
  f.top+=34;
}

function dataShort(rows,size){
  return rows.every(row=>width(row.name,size)<=36);
}

function panels(f,rows,stacked,annual){
  const size=f.phone&&!f.state.inset?11:13;
  const span=f.right-f.left;
  const above=stacked&&f.phone;
  const nameSpace=stacked&&!above?Math.min(span*.3,230):0;
  const compact=dataShort(rows,size)&&f.data.kind==='vertical';
  const hourly=compact&&rows.length===24&&rows.every((r,i)=>Number(r.name)===i);
  const capacity=stacked||annual||hourly?rows.length:Math.max(2,Math.floor((span-68)/(compact?46:f.phone?60:72)));
  const count=Math.ceil(rows.length/capacity);
  const available=f.bottom-f.top;
  const pitch=stacked?Math.max(37,available/rows.length):Math.max(180,available);
  const result=[];
  let top=f.top;
  for(let base=0;base<rows.length;base+=capacity){
    const visible=rows.slice(base,base+capacity);
    const space=stacked?nameSpace||span:(span-68)/visible.length;
    const every=hourly?Math.ceil(24*Math.max(...rows.map(r=>width(r.name,size)+5))/(span-68)):1;
    const names=visible.map((r,i)=>annual&&!stacked||i%every?[]:wrap(r.name,space*every-6,size));
    const depth=Math.max(...names.map(a=>a.length))*(size+4);
    const slot=above?pitch+depth:Math.max(pitch,depth+6);
    const label=annual||stacked?0:depth+16;
    const bottom=top+(stacked?slot*rows.length:count===1?Math.max(140,pitch-label):pitch);
    result.push({top,bottom,visible,base,names,above,depth,nameSpace,size});
    top=bottom+label+28;
  }
  room(f,top-f.top-28);
  return result;
}

export function columns(f){
  const {data,c,grow,phone,time,plan}=f;
  const clustered=data.kind==='clusters';
  const single=data.kind==='vertical';
  const stacked=data.kind==='stacked';
  const fields=data.fields;
  if(!single) key(f,fields);
  const rows=data.series;
  const annual=f.end&&!single;
  const values=[];
  if(!single) for(const row of rows){
    if(clustered) values.push(...row.parts);
    else for(const sign of [-1,1]){
      const total=row.parts.reduce((sum,v)=>sum+(v*sign>0?v:0),0);
      values.push(stacked?Math.sign(total)*100:total);
    }
  }
  const scale=single?plan.scale:domain(values);
  const sections=panels(f,rows,stacked,annual);
  const start=f.top;
  const floor=f.bottom;
  for(const section of sections){
    f.top=section.top;
    f.bottom=section.bottom;
    drawPanel(f,section,scale,annual);
  }
  f.top=start;
  f.bottom=floor;
  if(!annual&&!stacked) f.noBaseline=true;
}

function drawPanel(f,section,scale,annual){
  const {data,c,grow,phone,time,plan}=f;
  const {nameSpace,names,above,depth,visible,base,size}=section;
  const stacked=data.kind==='stacked';
  const single=data.kind==='vertical';
  const clustered=data.kind==='clusters';
  const fields=data.fields;
  const {left,y}=stacked?{left:f.left+nameSpace}:grid(f,scale);
  if(!stacked) f.baseline=left;
  const slot=(stacked?f.bottom-f.top:f.right-left)/visible.length;
  const length=Math.min((slot-(above?depth:0))*(clustered?.91:.72),stacked?36:78);
  const x=v=>mix(left,f.right,(v-scale.min)/(scale.max-scale.min));
  const origin=stacked?x(0):y(0);
  let hover;
  const chosen=selected(f);
  for(const [k,row] of visible.entries()){
    const i=k+base;
    const center=(stacked?f.top:left)+slot*(k+.5)+(above?depth/2:0);
    const reveal=single||!f.end?1:clamp(time-i+1);
    const amount=v=>mix(origin,stacked?x(v):y(v),grow*reveal);
    const yLabel=above?center-(slot+depth)/2+size/2+2:stacked?center-(names[k].length-1)*(size+4)/2:f.bottom+18;
    names[k].forEach((s,j)=>f.text(s,stacked?f.left:center,yLabel+j*(size+4),size,c.ink,stacked?'start':'middle',{role:'name'}));
    if(!reveal) continue;
    const parts=single?[at(row.values,time)]:row.parts;
    const total=parts.reduce((s,v)=>s+Math.abs(v??0),0);
    let pos=0,neg=0;
    for(const [j,v] of parts.entries()){
      if(v==null) continue;
      const value=stacked&&total?v*100/total:v;
      const start=clustered?0:value<0?neg:pos;
      const a=amount(start),b=amount(start+value);
      if(value<0) neg+=value;
      else pos+=value;
      const index=single?i:j;
      const field=fields[j];
      const custom=!single&&!data.fieldsFromRows&&plan.project.options.colors?.[field.i];
      const stroke=single?ink(f,i):custom||color(c,field.name,field.i,chosen);
      const full=f.state.focus==null?single||!chosen||chosen===field.i:f.state.focus===index;
      const band=clustered?length/parts.length:length;
      const u=center-length/2+(clustered?j*band:0);
      const lo=Math.min(a,b),extent=Math.abs(b-a);
      const attrs={role:'column',record:[i,j]};
      if(single) attrs.head={x:u+band/2,y:b,r:Math.min(6,band/2),square:true};
      const gap=Math.min(.8,band*.12);
      if(stacked) f.rect(lo,u,Math.max(0,extent-.65),band,stroke,full?1:.22,attrs);
      else f.rect(u,lo,band-gap,extent,full?stroke:muted(stroke,c.page),1,attrs);
      const px=stacked?(a+b)/2:u+band/2;
      const py=stacked?center:(a+b)/2;
      const name=single?row.name:row.name+' · '+field.name;
      const label=f.format(value,stacked?'%':data.unit,stacked?1:data.digits);
      f.target(px,py,index,name,label,{half:(stacked?band:extent)/2,span:(stacked?extent:band)/2,row:i});
      if(stacked&&full&&band>=18&&extent>width(label,11,true)+12&&f.state.focus==null){
        const foreground=contrast(stroke,'#000000')>=4.5?'#000000':'#ffffff';
        f.text(label,px,py,11,foreground,'middle',{mono:true,role:'part'});
      }
      if(single&&row.interval) whisker(f,i,px,row.interval.map(amount),false,Math.min(6,band*.42));
      if(single&&grow>.8&&width(label,11,true)<slot-1){
        const tip=row.interval?amount(v<0?Math.min(v,row.interval[0]):Math.max(v,row.interval[1])):b;
        f.text(label,px,tip+(v<0?11:-11),11,i===f.focus?c.blue:c.ink,'middle',{mono:true,halo:3,role:'value'});
      }
      if(!single&&f.state.focus===index&&i===f.state.row) hover={name,label,px,py};
    }
  }
  if(annual&&!stacked) ticks(f,data.years,i=>left+slot*(i+.5),String);
  if(hover){
    const {name,label,px,py}=hover;
    const s=short(name+'  '+label,f.right-left,phone?12:15);
    const half=width(s,phone?12:15)/2;
    f.text(s,clamp(px,left+half,f.right-half),clamp(py-18,f.top+8,f.bottom-10),phone?12:15,c.ink,'middle',{halo:6,weight:600});
  }
}
