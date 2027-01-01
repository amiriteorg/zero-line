import {clamp,mix} from '../motion/data.js';

const normal=name=>String(name).normalize('NFC').trim().toLowerCase();
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function shade(a,b,t){
  const byte=i=>Math.round(mix(a[i],b[i],t));
  return '#'+(0x1000000+byte(0)*65536+byte(1)*256+byte(2)).toString(16).slice(1);
}

// Identity belongs to a dimension and a name, never a row number or a
// rank. Duplicate identities cannot be followed unambiguously.
function heads(scene){
  const {data,plan}=scene;
  const dimension=normal(plan.project.table.columns[0].name);
  const marks=new Map();
  for(const item of scene.items){
    const i=item.record?.[0];
    const series=data.series[i];
    if(!series) continue;
    const point=item.head??(item.type==='dot'?item:null);
    if(!point||!Number.isFinite(point.x+point.y)) continue;
    const name=point.name??series.name;
    if(!name) continue;
    const role=point.roleName??(series.column!=null?'series':dimension);
    const key=JSON.stringify([role,normal(name)]);
    const fill=item.fill||item.stroke;
    if(!fill) continue;
    marks.set(key,marks.has(key)?null:{...point,name,item,colour:rgb(fill)});
  }
  return marks;
}

function layer(scene,partners){
  const marks=scene.items.filter(t=>t.type!=='text'&&(!partners.has(t)||t.type!=='dot'));
  const words=scene.items.filter(t=>['title','sentence','subtitle','credit'].includes(t.role));
  return {marks,words};
}

function fade(out,items,amount){
  if(!amount) return;
  for(const item of items) out.push({...item,opacity:(item.opacity??1)*amount});
}

// Cache both ends. The same progress produces the same picture on the
// way back, when seeking in a film and when dragging on the page.
export function journey(from,to){
  const targets=heads(to);
  const pairs=[];
  const partners=new Set();
  for(const [key,a] of heads(from)){
    const b=targets.get(key);
    if(!a||!b) continue;
    partners.add(a.item);
    partners.add(b.item);
    pairs.push([a,b]);
  }
  if(!pairs.length) return;
  const left=layer(from,partners);
  const right=layer(to,partners);
  return progress=>{
    if(progress<=0) return from;
    if(progress>=1) return to;
    const items=[];
    // The full scale fades before the marks lift off. Keep the outlines
    // of both plots faintly visible as a guide to their destinations.
    fade(items,left.marks,(1-progress)**4);
    fade(items,right.marks,progress**4);
    fade(items,left.words,clamp(1-2*progress));
    fade(items,right.words,clamp(2*progress-1));
    for(const [i,[a,b]] of pairs.entries()){
      const delay=.13*i/Math.max(1,pairs.length-1);
      const u=clamp((progress-delay)/.87);
      const t=u*u*(3-2*u);
      const x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);
      const r=mix(a.r,b.r,t);
      const fill=shade(a.colour,b.colour,t);
      const opacity=mix(a.item.opacity??1,b.item.opacity??1,t);
      const mark={role:'flight',name:a.name,x,y,r,fill,opacity};
      // A bar head is a square which rounds into a dot as it leaves
      // the bar. Resolve the corners only near either end of the run.
      const square=Math.max(a.square?1-4*t:0,b.square?4*t-3:0);
      if(square){
        const points=[];
        for(let j=0;j<20;j++){
          const angle=j*Math.PI/10;
          const dx=Math.cos(angle),dy=Math.sin(angle);
          const radius=r*mix(1,1/Math.max(Math.abs(dx),Math.abs(dy)),square);
          points.push([x+radius*dx,y+radius*dy]);
        }
        items.push({...mark,type:'path',points});
      }else items.push({...mark,type:'dot'});
    }
    return {...to,items,targets:[],controls:[]};
  };
}
