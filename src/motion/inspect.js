import {width} from './scene.js';
import {ink} from './axes.js';

function readable(color,page){
  function light(hex){
    const rgb=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255);
    return .05+rgb.reduce((v,n,i)=>v+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4),0);
  }
  const ratio=light(color)/light(page);
  return Math.max(ratio,1/ratio)>=4.5;
}
export function web(value){
  if(typeof value!=='string'||!/^https?:\/\//i.test(value)) return;
  try{return new URL(value).href}catch{return}
}

export function linkWords(f){
  const o=f.plan.project.options;
  const word=o.keyWord?.trim();
  const id=f.data.series.findIndex(s=>s.name===word);
  const links={title:web(o.titleURL),intro:web(o.introURL),credit:web(o.noteURL),annotation:web(o.noteURL)};
  for(const item of f.items.slice()){
    if(item.type!=='text') continue;
    if(links[item.role]) item.href=links[item.role];
    if(item.role!=='title'||id<0||!word||!item.label.includes(word)) continue;
    const colour=ink(f,id);
    if(!readable(colour,f.c.page)){
      f.contrastWarning=true;
      continue;
    }
    const start=item.label.indexOf(word);
    const before=item.label.slice(0,start);
    const after=item.label.slice(start+word.length);
    const x=item.x+width(before,item.size);
    item.label=before;
    f.items.push({...item,x,label:word,role:'title-key',fill:colour});
    if(after) f.items.push({...item,x:x+width(word,item.size),label:after});
  }
}

export function facts(f,hit){
  const {table,options:o}=f.plan.project;
  const s=f.data.series[hit.index];
  const index=hit.sourceRow??hit.observation??s?.row??table.rows.findIndex(r=>String(r[0])===hit.name);
  const row=table.rows[index];
  const value=(n,c)=>typeof n!=='number'?String(n??'—'):f.format(n,c?.type==='percent'?'%':c?.currency||c?.unit||'',o.detailDigits??c?.digits??0,true);
  const requested=String(o.detailFields||'').split(',').map(s=>s.trim());
  const rows=[];
  for(const name of requested){
    const i=table.columns.findIndex(c=>c.name===name);
    if(i>=0&&row) rows.push(name+'  '+value(row[i],table.columns[i]));
  }
  if(!rows.length) rows.push(hit.name+'  '+value(hit.value,f.data.measure));
  let values=s?.values||[],years=f.data.years;
  if(row&&values.length<=1){
    const fields=table.columns.map((c,i)=>i).filter(i=>/^\d{4}$/.test(table.columns[i].name));
    values=fields.map(i=>row[i]);
    years=fields.map(i=>table.columns[i].name);
  }
  const spark=o.spark&&o.spark!=='off'&&values.length>1;
  const description=[...rows];
  if(spark) description.push(...values.map((v,i)=>years[i]+' '+value(v,f.data.measure)));
  return {rows,description:description.join('. '),values:spark?values:[]};
}

export function inspector(area,canvas,status){
  const tip=document.createElement('div');
  tip.className='mark-card';
  tip.hidden=true;
  tip.setAttribute('aria-hidden','true');
  area.append(tip);
  const hide=()=>tip.hidden=true;
  function show(f,hit){
    const o=f.plan.project.options;
    if(!hit||!o.detailFields&&!o.spark&&o.detailDigits==null) return hide();
    const {rows,values,description}=facts(f,hit);
    status.textContent=description;
    tip.textContent=rows.join('\n');
    tip.style.background=f.c.page;
    tip.style.color=f.c.ink;
    if(values.length){
      const chart=document.createElement('canvas');
      chart.width=170;
      chart.height=40;
      tip.append(chart);
      const ctx=chart.getContext('2d');
      ctx.fillStyle=ctx.strokeStyle=f.c.blue;
      const a=Math.min(0,...values),b=Math.max(0,...values);
      const y=v=>38-36*(v-a)/(b-a||1);
      const step=168/values.length;
      let gap=true;
      for(const [i,v] of values.entries()){
        if(!Number.isFinite(v)){
          gap=true;
          continue;
        }
        const x=1+(i+.5)*step;
        if(o.spark==='bars') ctx.fillRect(x-step*.36,y(0),step*.72,y(v)-y(0));
        else if(gap) ctx.moveTo(x,y(v));
        else ctx.lineTo(x,y(v));
        gap=false;
      }
      ctx.lineWidth=2;
      ctx.stroke();
    }
    tip.hidden=false;
    const rect=canvas.getBoundingClientRect();
    const fit=(n,max)=>Math.max(6,Math.min(n,max-6))+'px';
    tip.style.left=fit(rect.left+hit.x+10,innerWidth-tip.offsetWidth);
    tip.style.top=fit(rect.top+hit.y-tip.offsetHeight-12,innerHeight-tip.offsetHeight);
  }
  const links=[];
  function anchors(f){
    let n=0;
    for(const t of f.items){
      if(!t.href||!t.label) continue;
      if(!links[n]){
        const a=document.createElement('a');
        a.className='chart-url';
        a.target='_blank';
        a.rel='noopener noreferrer';
        area.append(a);
        links.push(a);
      }
      const a=links[n++];
      a.href=t.href;
      a.setAttribute('aria-label',t.label);
      Object.assign(a.style,{left:t.x+'px',top:t.y-t.size*.55+'px',width:width(t.label,t.size)+'px',height:t.size*1.1+'px',color:t.fill});
    }
    while(links.length>n) links.pop().remove();
  }
  addEventListener('scroll',hide,true);
  addEventListener('resize',hide);
  return {show,hide,anchors,destroy(){
    removeEventListener('scroll',hide,true);
    removeEventListener('resize',hide);
  }};
}
