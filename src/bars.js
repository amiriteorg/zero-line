import {measure,wrap,fmt,round,domain} from './layout.js';

export function key(ctx,items){
  const {w,pad,add,text,ink}=ctx;
  let x=pad,y=ctx.top;
  for(const [name,c] of items){
    const space=measure(name)+30;
    if(x+space>w-pad && x>pad){
      x=pad;
      y+=21;
    }
    add(`<rect class="swatch" x="${x}" y="${y-10}" width="11" height="11" fill="${c}"/>`);
    text(x+16,y,name,ink,'start',12,'class="key"');
    x+=space;
  }
  return y+26;
}

export function bars(ctx){
  const {rows,columns,colors,o,w,pad,muted,grid,ink,text,line,add,unit}=ctx;
  const vertical=['columns','vertical'].includes(o.kind);
  const stack=o.kind==='stacked';
  const grouped=o.kind==='grouped';
  const single=o.kind==='bars'||o.kind==='vertical';
  const metric=o.metric||columns.length-1;
  const data=rows.map(row=>{
    const values=single?[row[metric]]:row.slice(1,grouped?3:undefined);
    const sum=values.reduce((s,v)=>Number.isFinite(v)?s+Math.abs(v):s,0);
    return {name:row[0],values:values.map(v=>!Number.isFinite(v)?null:stack&&sum?v*100/sum:v)};
  });
  if(o.kind==='bars') data.sort((a,b)=>(b.values[0]??-Infinity)-(a.values[0]??-Infinity));
  const totals=data.flatMap(({values})=>grouped?values:[
    values.reduce((a,v)=>a+Math.max(v,0),0),values.reduce((a,v)=>a+Math.min(v,0),0)
  ]);
  // A normalized row can sum to 100.00000000001. Keep its axis exact.
  const {min,max,ticks}=stack?domain(totals.some(v=>v<0)?[-100,100]:[0,100]):domain(totals);
  const items=columns.slice(1,grouped?3:undefined).map((c,i)=>[c.name,colors[i%colors.length]]);
  const top=key(ctx,single?[[columns[metric]?.name,colors[0]]]:items);
  const rect=(x,y,width,height,i)=>{
    add(`<rect class="bar" x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" fill="${colors[i%colors.length]}"/>`);
  };
  if(vertical){
    const left=pad+measure(max+unit)+12;
    const bottom=top+310;
    const step=(w-pad-left)/data.length;
    const y=v=>bottom-310*(v-min)/(max-min);
    for(const v of ticks){
      line(left,y(v),w-pad,y(v),v?grid:muted,'class="grid"');
      text(left-7,y(v)+4,v+unit,muted,'end',12,'class="ytick"');
    }
    let previous=-Infinity;
    data.forEach(({name,values},j)=>{
      const x=left+step*(j+.5);
      let pos=0,neg=0;
      values.forEach((v,i)=>{
        if(v===null) return;
        const start=v<0?neg:pos;
        if(v<0) neg+=v;
        else pos+=v;
        rect(x-step*.39,y(Math.max(start,start+v)),step*.78,Math.abs(y(start)-y(start+v)),i);
      });
      const length=measure(name);
      const center=Math.min(x,w-pad-length/2);
      if(center-length/2>previous+7){
        text(center,bottom+20,name,muted,'middle');
        previous=center+length/2;
      }
    });
    return bottom+24;
  }
  const names=Math.max(...data.map(d=>measure(d.name)));
  const above=w<460||names>w*.32;
  const left=pad+(above?0:names+14);
  const end=w-pad-(stack?0:measure(fmt(Math.max(-min,max),unit))+10);
  const x=v=>left+(end-left)*(v-min)/(max-min);
  let y=top;
  data.forEach(({name,values})=>{
    if(above){
      for(const s of wrap(name,w-pad*2)){
        text(pad,y,s,ink,'start',12,'class="category"');
        y+=18;
      }
      y-=9;
    }else text(pad,y+(grouped?20:13),name,ink,'start',12,'class="category"');
    let pos=0,neg=0;
    values.forEach((v,i)=>{
      if(v===null) return;
      const start=grouped?0:v<0?neg:pos;
      if(v<0) neg+=v;
      else pos+=v;
      const at=y+(grouped?19*i:0);
      rect(Math.min(x(start),x(start+v)),at,Math.abs(x(start+v)-x(start)),grouped?14:18,i);
      if(!stack) text(Math.max(x(0),x(v))+6,at+(grouped?11:13),fmt(v,unit),ink,'start',12,'class="amount"');
    });
    y+=grouped?49:32;
  });
  line(x(0),top+(above?8:0),x(0),y-13,muted,'class="zero"');
  if(stack){
    text(left,y+4,'0 %',muted);
    text(end,y+4,'100 %',muted,'end');
  }
  return y+6;
}
