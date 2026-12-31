import {domain} from '../layout.js';
import {at,clamp,mix} from './data.js';
import {color,width,wrap} from './scene.js';
import {ticks} from './layout.js';
import {grid,ink,page,short} from './axes.js';

function selected(f){
  const options=f.plan.project.options;
  return f.data.fieldsFromRows?f.data.fields.find(col=>col.name===options.highlight)?.i:options.stackFocus;
}

function key(f,fields){
  const {c,phone}=f;
  const size=phone?11:13;
  let x=f.left;
  const focus=selected(f);
  const limit=phone?10:16;
  const shown=fields.length>limit?fields.slice(0,limit-1):fields;
  for(const [j,col] of shown.entries()){
    const name=short(col.name,(f.right-f.left)*.48,size);
    const length=width(name,size)+32;
    if(x+length>f.right){
      x=f.left;
      f.top+=23;
    }
    const options=f.plan.project.options;
    const custom=!f.data.fieldsFromRows&&options.colors?.[col.i];
    const stroke=custom||color(c,col.name,col.i,focus);
    f.line(x,f.top,x+12,f.top,stroke,3,!focus||focus===col.i?1:.35);
    f.text(name,x+17,f.top,size,c.ink);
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

function category(f,name,x,slot,i){
  const size=f.phone?11:13;
  const rows=slot<80?2:1;
  const lines=wrap(name,rows*slot-5,size);
  const label=lines.length<=2?lines:[short(name,rows*slot-5,size)];
  const half=Math.max(0,...label.map(s=>width(s,size)/2));
  const center=clamp(x,f.pad+half,f.w-f.pad-half);
  const base=f.bottom+19+(i%rows)*33;
  if(rows===2) f.line(x,f.bottom,x,base-10,f.c.hair);
  label.forEach((s,j)=>f.text(s,center,base+j*(size+3),size,f.c.ink,'middle',{role:'name',halo:3}));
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
  const maxRows=stacked?Math.max(1,Math.floor((f.bottom-f.top)/(annual?22:37))):
    annual?rows.length:Math.max(2,Math.floor((f.right-f.left-54)/(phone?33:44)));
  const base=stacked&&annual?Math.max(0,Math.floor(time)-maxRows+1):page(f,rows.length,maxRows);
  const visible=rows.slice(base,base+maxRows);
  const values=[];
  if(!single) for(const row of rows){
    if(clustered) values.push(...row.parts);
    else for(const sign of [-1,1]){
      const total=row.parts.reduce((sum,v)=>sum+(v*sign>0?v:0),0);
      values.push(stacked?Math.sign(total)*100:total);
    }
  }
  const scale=single?plan.scale:domain(values);
  const cap=phone?55:82;
  const leftName=stacked?Math.min(phone?109:192,Math.max(...visible.map(r=>width(r.name,phone?12:15)))+14):0;
  if(!stacked&&!annual&&(f.right-f.left-cap)/visible.length<80) f.bottom-=39;
  const {left,y}=stacked?{left:f.left+leftName}:grid(f,scale);
  if(!stacked) f.baseline=left;
  const slot=(stacked?f.bottom-f.top:f.right-left)/visible.length;
  const length=Math.min(slot*(clustered?.91:.72),stacked?36:78);
  const x=v=>mix(left,f.right,(v-scale.min)/(scale.max-scale.min));
  const origin=stacked?x(0):y(0);
  let hover;
  const chosen=selected(f);
  for(const [k,row] of visible.entries()){
    const i=k+base;
    const center=(stacked?f.top:left)+slot*(k+.5);
    const reveal=single||!f.end?1:clamp(time-i+1);
    const amount=v=>mix(origin,stacked?x(v):y(v),grow*reveal);
    if(stacked){
      f.text(short(row.name,leftName-10,phone?12:15),f.left,center,phone?12:15,c.ink,'start',{role:'name'});
    }else if(!annual){
      category(f,row.name,center,slot,k);
    }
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
      const gap=Math.min(.8,band*.12);
      if(stacked) f.rect(lo,u,Math.max(0,extent-.65),band,stroke,full?.89:.22,attrs);
      else f.rect(u,lo,band-gap,extent,stroke,full?.91:.22,attrs);
      if(extent>24&&band>19){
        const span=stacked?band:band-gap;
        for(let offset=2;offset<span;offset+=3.5){
          if(stacked) f.line(lo,u+offset,lo+extent-.65,u+offset,c.page,.7,.53);
          else f.line(u+offset,lo,u+offset,lo+extent,c.page,.7,.53);
        }
      }
      const px=stacked?(a+b)/2:u+band/2;
      const py=stacked?center:(a+b)/2;
      const name=single?row.name:row.name+' · '+field.name;
      const label=f.format(value,stacked?'%':data.unit,stacked?1:data.digits);
      f.target(px,py,index,name,label,{half:(stacked?band:extent)/2,span:(stacked?extent:band)/2,row:i});
      if(single&&grow>.8&&width(label,11,true)<slot-1){
        f.text(label,px,b+(v<0?11:-11),11,i===f.focus?c.blue:c.ink,'middle',{mono:true,halo:3,role:'value'});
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
