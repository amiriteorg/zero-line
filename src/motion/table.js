import {room as extend} from './layout.js';
import {at,mix} from './data.js';
import {amountWidth} from './format.js';
import {wrap} from './scene.js';
import {page,position,short} from './axes.js';

export function table(f){
  const {plan,data,c,grow,time,phone}=f;
  const rows=data.series.map((s,i)=>({s,i,v:at(s.values,time)}));
  const o=plan.project.options;
  if(o.sortBy===0) rows.sort((a,b)=>a.s.name.localeCompare(b.s.name)*(o.descending?-1:1));
  else if(o.sortBy!==-1) rows.sort((a,b)=>(b.v??-Infinity)-(a.v??-Infinity));
  const size=phone?13:15;
  const nameWidth=(f.right-f.left)*(phone?.39:.30)-6;
  const names=data.series.map(r=>wrap(r.name,nameWidth,size));
  const lineHeight=size+4;
  const pitch=Math.max(phone?37:39,Math.max(...names.map(a=>a.length))*lineHeight+8);
  if(f.state.story) extend(f,rows.length*pitch+84);
  const count=Math.max(1,Math.floor((f.bottom-f.top-84)/pitch));
  const start=page(f,rows.length,count);
  const list=rows.slice(start,start+count);
  const x=f.left;
  const span=f.right-x;
  const left=x+span*(phone?.39:.30);
  const longest=amountWidth(f,size);
  const right=Math.min(x+span*(phone?.74:.83),f.right-longest-10);
  const heading=f.top+8;
  const top=f.top+28;
  const line=Math.min(Math.max(65,pitch),(f.bottom-top)/list.length);
  const measure=position(plan.scale,left,right);
  const label=data.series[0]?.column?'Series':plan.project.table.columns[0].name;
  f.text(short(label,left-x-8,size),x,heading,size,c.quiet);
  if(f.end) f.text(data.years[0]+' – '+data.years.at(-1),left,heading,12,c.quiet,'start',{mono:true});
  f.text(f.end?f.when:short(data.measure.name,f.right-right,12),f.right,heading,12,c.quiet,'end',{mono:!!f.end});
  for(const [j,{s,i,v}] of list.entries()){
    const y=top+(j+.5)*line;
    const selected=i===f.focus;
    const stroke=selected?c.blue:c.quiet;
    f.line(x,y-line/2,f.right,y-line/2,c.hair);
    if(v!=null&&!f.end){
      const zero=measure(0),to=mix(zero,measure(v),grow);
      f.rect(Math.min(zero,to),y-line*.29,Math.abs(to-zero),line*.58,stroke,selected?.26:.12);
    }
    if(f.end){
      const px=j=>mix(left,right,j/f.end);
      const py=position(s.scale??plan.scale,y+line*.27,y-line*.27);
      let path=[];
      for(let k=0;k<=time;k++){
        if(s.values[k]==null){
          f.shape(path,stroke,1.3);
          path=[];
        }else path.push([px(k),mix(y,py(s.values[k]),grow)]);
      }
      if(f.between&&v!=null) path.push([px(time),mix(y,py(v),grow)]);
      f.shape(path,stroke,selected?2:1.3);
      if(v!=null) f.dot(px(time),mix(y,py(v),grow),2.6,stroke);
    }
    const base=y-(names[i].length-1)*lineHeight/2;
    names[i].forEach((label,j)=>f.text(label,x,base+j*lineHeight,size,c.ink,'start',{role:'name',weight:selected?660:480}));
    f.text(f.format(v,s.unit,s.digits,false,s.format),f.right,y,size,selected?c.blue:c.ink,'end',{mono:true,role:'value'});
    f.target(x+span/2,y,i,s.name,v,{span:span/2,half:line/2});
  }
  f.bottom=top+list.length*line;
}
