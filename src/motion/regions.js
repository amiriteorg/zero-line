import {project,match,breaks,nameOf} from '../map.js';
import {widestSpan} from '../places.js';
import {at,mix} from './data.js';
import {width} from './scene.js';

function crop(ring,axis,edge,sign){
  const out=[];
  let a=ring.at(-1);
  for(const b of ring){
    const from=(a[axis]-edge)*sign>=0;
    const to=(b[axis]-edge)*sign>=0;
    if(from!==to){
      const t=(edge-a[axis])/(b[axis]-a[axis]);
      out.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);
    }
    if(to) out.push(b);
    a=b;
  }
  return out;
}

export function geographic(plan){
  const {features=[],options}=plan.project;
  const {series}=plan.data;
  const europe=!options.region||options.region==='europe';
  const world=options.region==='world';
  const {values}=match(features,series.map((s,i)=>[s.name,i]),options);
  const projected=features.map(feature=>{
    const g=feature.geometry;
    const polygons=g.type==='Polygon'?g.coordinates:g.coordinates.flat();
    const [name,index]=values.get(feature)||[nameOf(feature),-1];
    const rings=polygons.map(r=>europe?crop(r,0,60,-1):r).filter(r=>r.length>=3);
    return {name,index,rings:rings.map(r=>r.map(p=>project(p,europe)))};
  });
  const bounds=europe?[-.42,-.33,.61,.32]:[-Math.PI*.8,-1.25,Math.PI*.8,1.25];
  if(!europe&&!world){
    bounds.splice(0,4,Infinity,Infinity,-Infinity,-Infinity);
    for(const shape of projected) for(const ring of shape.rings) for(const [x,y] of ring){
      bounds[0]=Math.min(bounds[0],x);
      bounds[1]=Math.min(bounds[1],y);
      bounds[2]=Math.max(bounds[2],x);
      bounds[3]=Math.max(bounds[3],y);
    }
  }
  const [l,t,r,b]=bounds;
  const shapes=[];
  for(const region of projected){
    const rings=region.rings.map(ring=>crop(crop(crop(crop(ring,0,l,1),0,r,-1),1,t,1),1,b,-1)).filter(r=>r.length>=3);
    if(rings.length) shapes.push({...region,rings});
  }
  return {bounds,shapes,limits:breaks(options,series.flatMap(s=>s.values))};
}

function pixels(model,left,top,w,h){
  const key=[left,top,w,h].join();
  if(model.key===key) return model.pixels;
  const [l,t,r,b]=model.bounds;
  const scale=Math.min(w/(r-l),h/(b-t));
  const dx=left+(w-(r-l)*scale)/2;
  const dy=top+(h-(b-t)*scale)/2;
  model.key=key;
  model.pixels=model.shapes.map(shape=>{
    const rings=shape.rings.map(r=>r.map(([x,y])=>[dx+(x-l)*scale,dy+(y-t)*scale]));
    return {...shape,rings,...widestSpan(rings,[left,top,left+w,top+h])};
  }).sort((a,b)=>(b.span||0)-(a.span||0));
  return model.pixels;
}

export function regions(f){
  const {plan,data,c,time,grow,phone}=f;
  f.noBaseline=true;
  const {limits}=plan.map;
  const colors=f.night?['#282a32','#394665','#476699','#5b8def','#a9c5ff']:['#e3e5e9','#bfcfe7','#87a6d8','#467bc5','#163f89'];
  const right=phone?f.right:f.right-Math.min(315,f.w*.29);
  const top=f.top+(phone?102:-18);
  const shapes=pixels(plan.map,f.left,top,right-f.left,f.bottom-top);
  const taken=[];
  const selected=f.state.focus??plan.focus;
  const current=data.series.map(s=>at(s.values,time));
  const high=current[selected];
  const infoX=phone?f.left:right+30;
  const infoY=f.top+(phone?4:45);
  if(data.series[selected]){
    f.text(data.series[selected].name,infoX,infoY,phone?18:24,c.ink,'start',{weight:600,role:'name'});
    f.text(f.format(high),infoX,infoY+(phone?28:43),phone?20:30,c.blue,'start',{mono:true,role:'value'});
  }
  const keyY=phone?infoY+61:infoY+117;
  for(const [i,fill] of colors.entries()){
    const x=phone?f.left+i*(right-f.left)/5:infoX;
    const y=phone?keyY:keyY+i*33;
    const label=(i===0?'<':'≥')+f.tick(limits[Math.max(0,i-1)]);
    f.rect(x,y,phone?(right-f.left)/5-2:22,phone?6:13,fill);
    f.text(label,phone?x:x+33,phone?y+21:y+7,phone?11:14,c.quiet,'start',{mono:true});
  }
  for(const region of shapes){
    const {index,rings,name}=region;
    const v=current[index];
    const valid=Number.isFinite(v);
    const fill=valid?colors[limits.filter(t=>v>=t).length]:c.hair;
    const lit=f.state.focus==null||index===selected;
    f.items.push({type:'region',rings,fill,opacity:lit?1:.42,stroke:index===selected?c.ink:c.page,
      size:index===selected?1.9:.7,role:'region',record:[index],name,grow,base:f.bottom});
    if(valid) f.target(region.x??0,region.y??0,index,name,v,{rings});
  }
  if(grow<.85||plan.project.options.mapNames===false) return;
  for(const {index,name,x,y,span} of shapes){
    if(!span||!Number.isFinite(current[index])) continue;
    const size=phone?11:13;
    const half=width(name,size)/2+4;
    const py=mix(f.bottom,y,grow);
    if(span<half||x-half<f.left||x+half>right||py>f.bottom-11) continue;
    if(taken.some(other=>Math.abs(other.x-x)<other.half+half&&Math.abs(other.y-py)<21)) continue;
    taken.push({x,y:py,half});
    f.text(name,x,py,size,c.ink,'middle',{halo:4,weight:570,role:'place'});
  }
}
