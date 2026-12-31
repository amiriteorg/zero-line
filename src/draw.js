import {panelName,scaleNote,scalePolicy,unit as unitOf} from './suggest.js';
import {range,paintIntervals} from './intervals.js';
import {annotations} from './annotations.js';
import {labels,language} from './language.js';
import {escapeHTML as esc} from './data.js';
import {domain,seriesColors,measure,wrap,round} from './layout.js';
import {horizontal,calendarTicks,yearStep} from './time.js';
import {formatter,measures,rowFormats} from './numbers.js';
import {bars} from './bars.js';
import {changes,scatter} from './comparison.js';
import {map} from './map.js';
export function draw(project,w=600,dark=false,options={}){
  const {title,subtitle,source,table,options:o}=project;
  const {rows,columns}=table;
  const policy=o.kind==='small'&&scalePolicy(table);
  if(policy.wide){
    // Present the same observations down the page as in the live drawing.
    // Reader files contain typed rows, but may omit the original paste.
    const formats=rowFormats(project);
    const fields=rows.map((r,i)=>({...columns[1],digits:formats[i].digits,name:panelName(String(r[0]),formats[i].unit)}));
    const years=columns.slice(1).map((c,i)=>[+c.name,...rows.map(row=>row[i+1])]);
    const vertical={...table,columns:[{name:'Year',type:'number'},...fields],rows:years};
    return draw({...project,table:vertical},w,dark,options);
  }
  const independent=policy.units||policy.time&&policy.apart;
  const ink=dark?'#f1f0ec':'#18181b';
  const muted=dark?'#aaaab1':'#636369';
  const grid=dark?'#303035':'#dedbd3';
  const bg=dark?'#0b0b0d':'#fbf9f4';
  const colors=seriesColors(columns,dark,o.theme);
  const color=i=>{
    const chosen=o.colors?.[i];
    if(/^#[a-f0-9]{6}$/i.test(chosen)) return chosen;
    return o.focus && i!==o.focus ? (dark?'#acb0b4':'#666666'):colors[(i-1)%colors.length];
  };
  const unit=measures(project).percent?' %':'';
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
  paragraph(title,w<450?20:22,ink,'font-weight="bold"');
  paragraph(subtitle,14,muted);
  if(independent) paragraph(scaleNote+'.',14,muted);
  top+=22;
  const ctx={...formatter(project),project,independent,w,dark,pad,top,ink,bg,grid,muted,colors,color,text,line,add,unit,rows,columns,o,options};
  const renderers={map,arrows:changes,dots:changes,scatter,bars,columns:bars,stacked:bars,clusters:bars,grouped:bars,vertical:bars};
  if(!rows.some(row=>row.slice(1).some(Number.isFinite))){
    const cell=rows.find(row=>row.slice(1).some(Boolean))?.slice(1).find(Boolean);
    paragraph('No numbers to draw. '+(cell?'Check “'+cell+'” in the table.':'Enter a measurement.'),14,ink);
  }else top=(renderers[o.kind]||lines)(ctx)+18;
  if(project.footnote) paragraph(project.footnote,12,muted,'class="footnote"');
  if(source) paragraph(labels(language(project)).source+': '+source,12,muted);
  const h=top+pad;
  const background=options.transparent?'':`<rect width="${w}" height="${h}" fill="${bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${o.theme?.serif?'Times New Roman, Times, serif':'Host Grotesk, Arial, Helvetica, sans-serif'}" role="img" aria-label="${esc(title)}">${background}${parts.join('')}</svg>`;
}

function lines(ctx){
  const {w,pad,top,rows,columns,o,text,line,add,muted,color,unit,grid,value,number}=ctx;
  const small=o.kind==='small';
  const {interval,lines}=measures(ctx.project);
  const series=lines.filter(s=>rows.some(r=>Number.isFinite(r[s.i])));
  const shared=domain(rows.flatMap(r=>series.map(s=>r[s.i]).concat(interval?range(r,o):[])).concat(o.reference));
  const compact=w<500;
  const axis=horizontal(ctx.project.table,o.language);
  const multiple=annotations(ctx,axis,series);
  const note=!multiple&&!small&&o.note?wrap((compact?'1. ':'')+o.note,w-2*pad,13):[];
  const extra=multiple?.total??note.length*19+(note.length?10:0);
  const cols=small?Math.min(series.length||1,Math.max(1,Math.floor(w/200))):1;
  const cell=(w-pad*2)/cols;
  const widest=Math.max(0,...series.map(s=>measure(s.name)));
  const labelWidth=Math.max(0,...series.map(s=>measure(s.name+' '+value(rows.at(-1)[s.i],s.i))))+14;
  const stacked=labelWidth>w*.37;
  const concise=w<400&&series.length>1;
  const endRoom=concise?Math.floor(w*.30):Math.min(w*.49,stacked?widest+14:labelWidth);
  const below=!small&&w<285;
  const room=below?20:small?22:endRoom;
  const tick=v=>ctx.independent?number(v):ctx.tick(v,series[0]?.i,unit);
  const axisWidth=Math.max(...shared.ticks.map(t=>measure(tick(t))))+6;
  const category=!axis.time&&columns[0].type==='text';
  const slot=(cell-room-axisWidth)/Math.max(1,rows.length-1);
  const indexed=category&&rows.some(r=>measure(r[0])+10>Math.min(slot,2*room,2*axisWidth));
  // Reserve each block's full height before packing labels around their endpoints.
  let required=0;
  let heading=0;
  for(const s of series){
    if(small){
      const name=ctx.independent?panelName(s.name,unitOf(s)):s.name;
      s.heading=wrap(name,cell-10,13);
      heading=Math.max(heading,22+18*(s.heading.length-1));
    }else if(!below){
      const amount=value(rows.at(-1)[s.i],s.i);
      s.lines=stacked||concise?wrap(s.name,endRoom-12):[s.name+' '+amount];
      s.values=(stacked||concise)&&(!concise||o.focus===s.i)?wrap(amount,endRoom-12):[];
      s.space=2+18*(s.lines.length+s.values.length);
      required+=s.space;
    }
  }
  const height=small?125:Math.max(w<450?285:345,required);
  const panelHeight=height+50+heading+(small&&axis.dates?18:0);
  let foot=0;
  let tickDepth=0;
  const panels=small?series.map(s=>[s]):[series];
  panels.forEach((group,n)=>{
    const x0=pad+cell*(n%cols);
    const y0=top+(multiple?.above??(compact?0:extra))+Math.floor(n/cols)*panelHeight+heading;
    const {min,max,ticks}=ctx.independent?domain(rows.map(r=>r[group[0].i])):shared;
    const left=x0+(ctx.independent?Math.max(...ticks.map(v=>measure(tick(v))))+6:axisWidth);
    const right=x0+cell-room;
    const bottom=y0+height;
    const x=j=>left+(right-left)*axis.at(j);
    const y=v=>bottom-height*(v-min)/(max-min);
    const handle=id=>`tabindex="0" data-move="${id}" class="${id}"`;
    if(!small&&o.band){
      const [a,b]=o.band;
      add(`<rect ${handle('band')} x="${round(Math.min(x(a),x(b)))}" y="${y0}" width="${round(Math.abs(x(b)-x(a)))}" height="${height}" fill="${color(1)}" opacity=".14"/>`);
    }
    if(interval) paintIntervals(ctx,x,y,color(series[0]?.i||1));
    if(small) group[0].heading.forEach((s,i)=>text(x0,y0-heading+2+i*18,s,color(group[0].i),'start',13,'font-weight="bold"'));
    for(const v of ticks){
      if(small&&v!==ticks[0]&&v!==ticks.at(-1)) continue;
      line(left,y(v),right,y(v),v===0?muted:grid,'class="grid"');
      text(left-6,y(v)+4,tick(v),muted,'end',12,`class="ytick" data-tick="${v}"`);
    }
    const count=Math.max(1,Math.floor((right-left)/Math.max(52,measure(rows[0]?.[0])+10)));
    const years=rows.every((r,i)=>Number.isInteger(r[0])&&r[0]===rows[0][0]+i);
    const stride=category?Math.max(1,Math.ceil(24/Math.max(1,slot))):Math.max(1,Math.ceil((rows.length-1)/count));
    if(years){
      const last=rows.length-1;
      const step=yearStep(last,(right-left)/Math.max(1,last));
      for(let index=0;index<=last;index+=step){
        text(x(index),bottom+21,rows[index][0],muted,'middle',12,'class="xtick" font-family="Arial, Helvetica, sans-serif"');
      }
    }else if(axis.time){
      for(const tick of calendarTicks(axis,rows,x,x0,x0+cell-3)){
        text(tick.center,bottom+21+tick.y,tick.value,muted,'middle',12,'class="xtick"');
        tickDepth=Math.max(tickDepth,tick.y);
      }
    }else{
      for(let index=0;index<rows.length;index+=stride){
        text(x(index),bottom+21,indexed?index+1:rows[index][0],muted,'middle',12,'class="xtick"');
      }
    }
    if(!small&&Number.isFinite(o.reference)){
      line(left,y(o.reference),right,y(o.reference),muted,'class="reference" stroke-width="2" stroke-dasharray="6 3"');
      add(`<rect ${handle('reference')} x="${left}" y="${y(o.reference)-6}" width="${right-left}" height="12" fill="transparent"/>`);
    }
    const labels=[];
    for(const item of group){
      const {i,name}=item;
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
        (segment.valuesExact??=[]).push(v);
      }
      const c=color(i);
      for(const path of paths){
        if(o.kind==='area') add(`<polygon points="${path[0][0]},${y(0)} ${path.join(' ')} ${path.at(-1)[0]},${y(0)}" fill="${c}" opacity=".09"/>`);
        if(path.length===1) add(`<circle cx="${path[0][0]}" cy="${path[0][1]}" r="3" fill="${c}"/>`);
        add(`<polyline class="series" data-series="${i}" data-values="${path.valuesExact.join(' ')}" points="${path.join(' ')}" fill="none" stroke="${c}" stroke-width="${o.focus===i?3:o.focus?1.35:2}" stroke-linejoin="round"/>`);
      }
      if(!small){
        const [end,at]=paths.at(-1).at(-1);
        labels.push({...item,c,end,at,value:value(rows.at(-1)[i],i)});
      }
    }
    multiple?.paint(x,y,y0,bottom+tickDepth);
    if(note.length){
      const idx=o.anchor??0;
      const at=rows[idx]?.[o.noteSeries||series[0]?.i];
      if(Number.isFinite(at)){
        const px=x(idx),py=y(at);
        if(compact){
          add(`<circle cx="${px}" cy="${py}" r="10" fill="${ctx.ink}"/>`);
          text(px,py+4,'1',ctx.bg,'middle',12,handle('note'));
        }else{
          line(px,y0-12,px,py,muted,'class="leader"');
          add(`<circle cx="${px}" cy="${py}" r="4" fill="${ctx.ink}"/>`);
        }
        const longest=Math.max(...note.map(s=>measure(s,13)));
        const start=compact?pad:Math.max(pad,Math.min(w-pad-longest,px-longest/2));
        note.forEach((s,j)=>text(start,(compact?bottom+49+tickDepth:top)+19*j,s,ctx.ink,'start',13,compact?'':handle('note')));
      }
    }
    labels.sort((a,b)=>a.at-b.at);
    if(below){
      for(const l of labels){
        for(const s of wrap(l.name+' '+l.value,w-pad*2)){
          text(pad,bottom+45+tickDepth+foot,s,l.c);
          foot+=19;
        }
      }
      return;
    }
    let next=y0,remaining=required;
    for(const l of labels){
      const start=Math.max(next,Math.min(l.at-l.space/2,bottom-remaining));
      const yy=start+l.space/2;
      next=start+l.space;
      remaining-=l.space;
      line(l.end,l.at,right+10,yy,l.c);
      const attr=role=>`class="${role}" data-series="${l.i}"`;
      const base=start+14;
      l.lines.forEach((s,i)=>text(right+11,base+i*18,s,l.c,'start',12,i?'':attr('name')));
      l.values.forEach((s,i)=>text(right+11,base+(l.lines.length+i)*18,s,l.c,'start',12,i?'':attr('value')));
    }
  });
  let last=top+extra+tickDepth+foot+Math.ceil(panels.length/cols)*panelHeight-(small?22:24);
  if(indexed) rows.forEach((row,i)=>{
    for(const s of wrap((i+1)+'. '+row[0],w-2*pad)){
      last+=19;
      text(pad,last,s,muted);
    }
  });
  return last;
}
