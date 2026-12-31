import {escapeHTML as esc} from './data.js';

// Reserve advance widths in ems, rounded up for Arial, Helvetica and Liberation Sans.
export function measure(value, size=12) {
  let em=0;
  for(const c of String(value)){
    if(".,:; !ilI'|".includes(c)) em+=.34;
    else if("ftrj".includes(c)) em+=.42;
    else if("MWmw%@".includes(c) || c.codePointAt(0)>255) em+=1.05;
    else if(/[A-Z]/.test(c)) em+=.81;
    else em+=.64;
  }
  return Math.ceil(em*size);
}

export function wrap(value, room, size=12){
  const lines=[];
  let line='';
  for(const word of String(value||'').trim().split(/\s+/)){
    if(line && measure(line+' '+word,size)>room){
      lines.push(line);
      line='';
    }
    if(line) line+=' ';
    for(const c of word){
      if(measure(line+c,size)>room){
        lines.push(line);
        line='';
      }
      line+=c;
    }
  }
  if(line) lines.push(line);
  return lines;
}

export const palette = dark => dark ?
 ['#68caff','#ffae70','#81d6ae','#d3acff','#ffd46d','#ff99bb','#a4bcff','#acda70','#dfb494']:
 ['#005999','#a34105','#007453','#7344a7','#795900','#aa2b59','#4257a3','#526c10','#794638'];
export const fmt = (n,unit='')=> Number.isFinite(n)?n.toFixed(1)+unit:'—';
export const round = x=>Math.round(x*1000)/1000;

export function domain(values){
  let low=0, high=0;
  for(const v of values) if(Number.isFinite(v)){
    low=Math.min(low,v);
    high=Math.max(high,v);
  }
  const span=(high-low)||1;
  const base=10**Math.floor(Math.log10(span/4));
  const step=[1,2,2.5,5,10].find(n=>n*base>=span/5)*base;
  const min=Math.floor(low/step)*step;
  const max=Math.ceil((low===high?1:high)/step)*step;
  const ticks=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>+(min+i*step).toPrecision(8));
  return {min,max,ticks};
}

export function draw(project,w=600,dark=false,options={}){
  const {title,subtitle,source,table,options:o}=project;
  const {rows,columns}=table;
  const ink=dark?'#f1f3f5':'#161b23';
  const muted=dark?'#bcc5d0':'#505c69';
  const grid=dark?'#414852':'#dde1e6';
  const bg=dark?'#171b21':'#ffffff';
  const colors=palette(dark);
  const color=i=>o.focus && i!==o.focus ? (dark?'#acb0b4':'#666666'):colors[(i-1)%colors.length];
  const unit=o.percent?' %':'';
  const pad=w<450?12:20;
  const parts=[];
  const add=markup=>parts.push(markup);
  const text=(x,y,s,fill=ink,anchor='start',size=12,attr='')=>
    add(`<text x="${round(x)}" y="${round(y)}" fill="${fill}" text-anchor="${anchor}" font-size="${size}" ${attr}>${esc(s)}</text>`);
  const line=(x,y,x2,y2,stroke=grid,attr='')=>
    add(`<line x1="${round(x)}" y1="${round(y)}" x2="${round(x2)}" y2="${round(y2)}" stroke="${stroke}" ${attr}/>`);
  let top=pad;
  function paragraph(value,size,fill,attr=''){
    for(const s of wrap(value,w-2*pad,size)){
      text(pad,top+size,s,fill,'start',size,attr);
      top+=size+5;
    }
  }
  paragraph(title,w<450?18:22,ink,'font-weight="bold"');
  paragraph(subtitle,14,muted);
  top+=22;
  const ctx={project,w,dark,pad,top,ink,bg,grid,muted,colors,color,text,line,add,unit,rows,columns,o,options};
  const renderers={};
  top=(renderers[o.kind]||lines)(ctx)+18;
  if(source) paragraph('Source: '+source,12,muted);
  const h=top+pad;
  const background=options.transparent?'':`<rect width="${w}" height="${h}" fill="${bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, Helvetica, sans-serif" role="img" aria-label="${esc(title)}">${background}${parts.join('')}</svg>`;
}

function lines(ctx){
  const {w,pad,top,rows,columns,o,text,line,add,muted,color,unit,grid}=ctx;
  const small=o.kind==='small';
  const series=columns.slice(1).map((col,j)=>({name:col.name,i:j+1})).filter(s=>rows.some(r=>Number.isFinite(r[s.i])));
  const {min,max,ticks}=domain(rows.flatMap(r=>r.slice(1)));
  const cols=small?Math.min(series.length||1,Math.max(1,Math.floor(w/200))):1;
  const cell=(w-pad*2)/cols;
  const labelWidth=Math.max(0,...series.map(s=>measure(s.name)))+measure(' 99.9'+unit)+18;
  const stacked=labelWidth>w*.37;
  const room=small?22:Math.min(w*.49,stacked?Math.max(100,labelWidth-measure(' 99.9'+unit)):labelWidth);
  const height=small?125:Math.max(w<450?285:345,series.length*(stacked?40:20));
  const panels=small?series.map(s=>[s]):[series];
  panels.forEach((group,n)=>{
    const x0=pad+cell*(n%cols);
    const y0=top+Math.floor(n/cols)*(height+72)+(small?22:0);
    const left=x0+Math.max(...ticks.map(t=>measure(t+unit)))+6;
    const right=x0+cell-room;
    const bottom=y0+height;
    const x=j=>left+(right-left)*j/Math.max(1,rows.length-1);
    const y=v=>bottom-height*(v-min)/(max-min);
    if(small) text(x0,y0-20,group[0].name,color(group[0].i),'start',13,'font-weight="bold"');
    for(const v of ticks){
      if(small && v!==min && v!==max) continue;
      line(left,y(v),right,y(v),v===0?muted:grid,'class="grid"');
      text(left-6,y(v)+4,v+unit,muted,'end',12,'class="ytick"');
    }
    const count=Math.max(1,Math.floor((right-left)/Math.max(52,measure(rows[0]?.[0])+10)));
    for(let k=0;k<=Math.min(count,rows.length-1);k++){
      const index=Math.round(k*(rows.length-1)/count);
      text(x(index),bottom+21,rows[index][0],muted,'middle',12,'class="xtick"');
    }
    const labels=[];
    for(const {i,name} of group){
      const paths=[];
      let segment=[];
      for(let j=0;j<rows.length;j++){
        const v=rows[j][i];
        if(!Number.isFinite(v)){
          if(!o.join) segment=[];
          continue;
        }
        if(!segment.length) paths.push(segment);
        segment.push([round(x(j)),round(y(v))]);
      }
      const c=color(i);
      for(const path of paths){
        if(o.kind==='area') add(`<polygon points="${path[0][0]},${y(0)} ${path.join(' ')} ${path.at(-1)[0]},${y(0)}" fill="${c}" opacity=".09"/>`);
        if(path.length===1) add(`<circle cx="${path[0][0]}" cy="${path[0][1]}" r="3" fill="${c}"/>`);
        add(`<polyline class="series" data-series="${i}" points="${path.join(' ')}" fill="none" stroke="${c}" stroke-width="${o.focus===i?3:o.focus?1.35:2}" stroke-linejoin="round"/>`);
      }
      if(!small){
        const [end,at]=paths.at(-1).at(-1);
        labels.push({i,name,c,end,at,value:fmt(rows.at(-1)[i],unit)});
      }
    }
    labels.sort((a,b)=>a.at-b.at);
    let next=y0;
    for(const [index,l] of labels.entries()){
      const gap=stacked?40:20;
      const yy=Math.max(next,Math.min(l.at,bottom-(labels.length-index-1)*gap-(stacked?10:0)));
      next=yy+gap;
      line(l.end,l.at,right+10,yy,l.c);
      const attr=`class="name" data-series="${l.i}"`;
      text(right+13,yy+(stacked?-3:4),l.name,l.c,'start',12,attr);
      text(stacked?right+13:w-pad,yy+(stacked?16:4),l.value,l.c,stacked?'start':'end',12,`class="value" data-series="${l.i}"`);
    }
  });
  return top+Math.ceil(panels.length/cols)*(height+72)-(small?22:46);
}
