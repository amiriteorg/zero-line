import {categoryOrder} from './order.js';
import {contrast} from './audit.js';
import {palette} from './layout.js';
import {orderedLabels} from './calendar.js';
import {numericField} from './suggest.js';
import {horizontal,yearStep} from './time.js';
import {measure,wrap,round,domain} from './layout.js';

export function key(ctx,items){
  const {w,pad,add,text,ink}=ctx;
  let x=pad,y=ctx.top;
  for(const [name,c] of items){
    const labels=wrap(name,w-pad*2-18);
    const space=measure(name)+30;
    if(x+space>w-pad && x>pad){
      x=pad;
      y+=21;
    }
    add(`<rect class="swatch" x="${x}" y="${y-10}" width="11" height="11" fill="${c}"/>`);
    labels.forEach((s,j)=>text(x+16,y+18*j,s,ink,'start',12,j?'':'class="key"'));
    y+=18*(labels.length-1);
    x+=space;
  }
  return y+26;
}

export function bars(ctx){
  const {rows,columns,o,w,pad,muted,grid,ink,text,line,add,unit,number,value}=ctx;
  const clusters=o.kind==='clusters';
  let vertical=clusters||['columns','vertical'].includes(o.kind);
  const stack=o.kind==='stacked';
  const focus=(stack||o.kind==='columns')&&o.stackFocus;
  const colors=ctx.colors.map((c,i)=>{
    if(!focus) return o.colors?.[i+1]||c;
    if(i+1===focus) return o.colors?.[i+1]||palette(ctx.dark)[0];
    return ctx.dark?'#ababab':'#696969';
  });
  const pairs=o.kind==='grouped';
  const grouped=pairs||clusters;
  const single=o.kind==='bars'||o.kind==='vertical';
  const metric=o.metric||Math.max(1,columns.findLastIndex(numericField));
  if(single&&columns.slice(1).filter(numericField).length>1){
    for(const name of wrap(columns[metric].name,w-pad*2,13)){
      text(pad,ctx.top,name,muted,'start',13,'class="metric"');
      ctx.top+=23;
    }
  }
  const axis=horizontal(ctx.project.table,o.language);
  const data=rows.map((row,index)=>{
    const values=single?[row[metric]]:row.slice(1,pairs?3:undefined);
    const sum=values.reduce((s,v)=>Number.isFinite(v)?s+Math.abs(v):s,0);
    return {row:index,name:axis.label(index),values:values.map(v=>!Number.isFinite(v)?null:stack&&sum?v*100/sum:v)};
  });
  if(o.kind==='bars'&&!axis.time&&!orderedLabels(rows.map(r=>r[0]))) data.sort((a,b)=>(b.values[0]??-Infinity)-(a.values[0]??-Infinity));
  const omitted=o.first20&&o.kind==='bars'?data.splice(20).length:0;
  if(single||stack||pairs) categoryOrder(data,o.barOrder);
  const totals=data.flatMap(({values})=>grouped?values:[
    values.reduce((a,v)=>a+Math.max(v,0),0),values.reduce((a,v)=>a+Math.min(v,0),0)
  ]);
  // A normalized row can sum to 100.00000000001. Keep its axis exact.
  const {min,max,ticks}=stack?domain(totals.some(v=>v<0)?[-100,100]:[0,100]):domain(totals);
  const items=columns.slice(1,pairs?3:undefined).map((c,i)=>[c.name,colors[i%colors.length]]);
  const names=Math.max(...data.map(d=>measure(d.name)));
  const categories=columns[0].type==='text';
  const tick=v=>ctx.tick(v,single?metric:1,unit);
  const axisWidth=Math.max(...ticks.map(t=>measure(tick(t))))+12;
  const slot=(w-2*pad-axisWidth)/data.length;
  const fallback=vertical&&(categories&&names+8>slot||clusters&&items.length*7>slot);
  if(fallback){
    vertical=false;
    text(pad,ctx.top,'Horizontal bars leave room for every name.',muted);
    ctx.top+=26;
  }
  const combined=stack||o.kind==='columns';
  const above=w<460||names>w*.32;
  const gutter=negative=>combined?0:Math.max(0,...data.flatMap(d=>d.values.map((v,i)=>
    Number.isFinite(v)&&(v<0)===negative?measure(value(v,single?metric:i+1))+10:0)));
  const left=pad+(above?0:names+14)+gutter(true);
  const end=w-pad-gutter(false);
  const x=v=>left+(end-left)*(v-min)/(max-min);
  const direct=items.map(([name],i)=>stack&&x(data[0]?.values[i])-x(0)>measure(name)+8);
  const keys=items.filter((_,i)=>!direct[i]);
  const top=(single?ctx.top:key(ctx,keys))+(stack?22:0);
  const rect=(x,y,width,height,i,row,v)=>{
    const column=single?metric:i+1;
    const raw=rows[row][column];
    add(`<rect class="bar" data-row="${row}" data-column="${column}" data-value="${raw}" data-length="${v}" x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" fill="${colors[single?metric-1:i]}" stroke="${ctx.bg}" stroke-width="0.8"/>`);
  };
  if(vertical){
    const left=pad+axisWidth;
    const bottom=top+310;
    const step=(w-pad-left)/data.length;
    const y=v=>bottom-310*(v-min)/(max-min);
    for(const v of ticks){
      line(left,y(v),w-pad,y(v),v?grid:muted,'class="grid"');
      text(left-7,y(v)+4,tick(v),muted,'end',12,'class="ytick"');
    }
    let previous=-Infinity;
    data.forEach(({name,values,row},j)=>{
      const x=left+step*(j+.5);
      let pos=0,neg=0;
      values.forEach((v,i)=>{
        if(v===null) return;
        if(clusters){
          // Reserve the same slot for each series, even when a value is missing.
          const span=step*.78/values.length;
          rect(x-step*.39+span*(i+.04),y(Math.max(0,v)),span*.92,Math.abs(y(v)-y(0)),i,row,v);
          return;
        }
        const start=v<0?neg:pos;
        if(v<0) neg+=v;
        else pos+=v;
        rect(x-step*.39,y(Math.max(start,start+v)),step*.78,Math.abs(y(start)-y(start+v)),i,row,v);
      });
      const length=measure(name);
      const center=Math.min(x,w-pad-length/2);
      const showYear=axis.years;
      // The last label is nudged inward by up to half its width.
      const interval=yearStep(data.length-1,step/(1+Math.max(0,31-step)/62));
      if(showYear?j%interval===0:center-length/2>previous+7){
        text(center,bottom+20,name,muted,'middle',12,'class="category"');
        previous=center+length/2;
      }
    });
    return bottom+24;
  }
  const groupHeight=grouped?items.length*19-5:18;
  let y=top;
  data.forEach(({name,values,row},index)=>{
    if(above){
      for(const s of wrap(name,w-pad*2)){
        text(pad,y,s,ink,'start',12,'class="category"');
        y+=18;
      }
      y-=9;
    }else text(pad,y+groupHeight/2+4,name,ink,'start',12,'class="category"');
    let pos=0,neg=0;
    values.forEach((v,i)=>{
      if(v===null) return;
      const start=grouped?0:v<0?neg:pos;
      if(v<0) neg+=v;
      else pos+=v;
      const at=y+(grouped?19*i:0);
      rect(Math.min(x(start),x(start+v)),at,Math.abs(x(start+v)-x(start)),grouped?14:18,i,row,v);
      if(stack){
        const center=(x(start)+x(start+v))/2;
        if(!index&&direct[i]) text(center,top-(above?24:8),items[i][0],ink,'middle',12,'class="key"');
        const label=number(v,1)+' %';
        if(Math.abs(x(start+v)-x(start))>measure(label)+8){
          const foreground=contrast(colors[i],'#000000')>=4.5?'#000000':'#ffffff';
          text(center,at+13,label,foreground,'middle',12,'class="part"');
        }
      }
      if(!combined) text(x(v)+(v<0?-6:6),at+(grouped?11:13),value(v,single?metric:i+1),ink,v<0?'end':'start',12,'class="amount"');
    });
    if(above) line(x(0),y,x(0),y+groupHeight,muted,'class="zero"');
    y+=groupHeight+16+(above?16:0);
  });
  if(!above) line(x(0),top,x(0),y-13,muted,'class="zero"');
  if(stack){
    if(min<0) text(left,y+4,'−100 %',muted);
    text(x(0),y+4,'0 %',muted,min<0?'middle':'start');
    text(end,y+4,'100 %',muted,'end');
  }
  if(omitted){
    text(pad,y+8,'and '+omitted+' more',muted);
    y+=23;
  }
  return y+6;
}
