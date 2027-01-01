import {project,match,breaks,nameOf} from '../map.js';
import {widestSpan} from '../places.js';
import {at,mix,clamp} from './data.js';
import {width} from './scene.js';
import {room} from './layout.js';

function crop(ring,axis,edge,sign){
  const out=[];
  if(!ring.length) return out;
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

// Split rings at 20° E before shifting the meridian, so no segment
// connects opposite edges of a Pacific-centred view.
function pacific(rings){
  return rings.flatMap(ring=>[
    crop(ring,0,20,-1).map(([x,y])=>[x+160,y]),
    crop(ring,0,20,1).map(([x,y])=>[x-200,y])
  ]).filter(r=>r.length>=3);
}

export function geographic(plan){
  const {options}=plan.project;
  const hidden=String(options.omit||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
  const features=(plan.project.features||[]).filter(f=>!hidden.includes(nameOf(f).toLowerCase())&&!hidden.includes(f.properties.NAME?.toLowerCase()));
  const {series}=plan.data;
  const europe=!options.region||options.region==='europe';
  const world=options.region==='world';
  const {values}=match(features,series.map((s,i)=>[s.name,i]),options);
  const projected=features.map(feature=>{
    const g=feature.geometry;
    const polygons=g.type==='Polygon'?g.coordinates:g.coordinates.flat();
    const [name,index]=values.get(feature)||[nameOf(feature),-1];
    const rings=polygons.map(r=>europe?crop(crop(r,1,34,1),1,72,-1):r).filter(r=>r.length>=3);
    const coast=options.pacific?pacific(rings):rings;
    return {name,index,rings:coast.map(r=>r.map(p=>project(p,europe)))};
  });
  // Clip at the projected position of 45° E in central Europe. Cutting
  // along the curved meridian itself would draw a false diagonal coast.
  const bounds=europe?[-.33,-.327,project([45,50],true)[0],.317]:[-Math.PI*.8,-1.25,Math.PI*.8,1.25];
  let local=false;
  if(options.fit&&!options.pacific){
    const points=series.map(s=>project(s.coords,europe));
    const x=points.map(p=>p[0]),y=points.map(p=>p[1]);
    const dx=Math.max(...x)-Math.min(...x),dy=Math.max(...y)-Math.min(...y);
    const span=Math.max(dx,dy,.004);
    local=span<.12;
    if(europe||span<2.5){
      const pad=span*.15;
      bounds.splice(0,4,Math.min(...x)-pad,Math.min(...y)-pad,Math.max(...x)+pad,Math.max(...y)+pad);
    }
  }
  if(hidden.length||!europe&&!world){
    bounds.splice(0,4,Infinity,Infinity,-Infinity,-Infinity);
    for(const shape of projected.filter(s=>!hidden.length||!values.size||s.index>=0)) for(const ring of shape.rings) for(const [x,y] of ring){
      bounds[0]=Math.min(bounds[0],x);
      bounds[1]=Math.min(bounds[1],y);
      bounds[2]=Math.max(bounds[2],x);
      bounds[3]=Math.max(bounds[3],y);
    }
  }
  const [l,t,r,b]=bounds;
  const shapes=[];
  for(const region of projected){
    if(hidden.length&&values.size&&region.index<0) continue;
    const rings=region.rings.map(ring=>crop(crop(crop(crop(ring,0,l,1),0,r,-1),1,t,1),1,b,-1)).filter(r=>r.length>=3);
    if(rings.length) shapes.push({...region,rings});
  }
  const locate=([lon,lat])=>project([options.pacific?lon+(lon<=20?160:-200):lon,lat],europe);
  return {bounds,shapes,europe,local,locate,limits:breaks(options,series.flatMap(s=>s.values))};
}

export function pixels(model,left,top,w,h){
  const key=[left,top,w,h].join();
  if(model.key===key) return model.pixels;
  const [l,t,r,b]=model.bounds;
  const scale=Math.min(w/(r-l),h/(b-t));
  const dx=left+(w-(r-l)*scale)/2;
  const dy=top+(h-(b-t)*scale)/2;
  model.point=([x,y])=>[dx+(x-l)*scale,dy+(y-t)*scale];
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
  room(f,f.side?276:phone?320:305);
  const colors=f.night?['#282a32','#394665','#476699','#5b8def','#a9c5ff']:['#e3e5e9','#bfcfe7','#87a6d8','#467bc5','#163f89'];
  const right=phone||f.side?f.right:f.right-Math.min(315,f.w*.29);
  const left=f.side?f.left+f.side+24:f.left;
  const top=f.side?f.pad*.7:f.top+(phone?102:-18);
  const edge=phone&&plan.map.europe?f.pad-2:0;
  const bottom=f.bottom+(plan.map.europe?25:0);
  const shapes=pixels(plan.map,left-edge,top,right-left+edge*2,bottom-top);
  const taken=[];
  const selected=f.state.focus??plan.focus;
  const current=data.series.map(s=>at(s.values,time));
  const high=current[selected];
  const infoX=phone||f.side?f.left:right+30;
  const infoY=f.top+(phone?4:f.side?12:45);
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
      size:index===selected?1.9:.7,role:'region',record:[index],name,grow,base:f.bottom,
      head:valid?{x:region.x,y:region.y,r:Math.min(9,Math.max(3,region.span*.3))}:null});
    if(valid) f.target(region.x??0,region.y??0,index,name,v,{rings});
  }
  if(grow<.85) return;
  const labels=plan.project.options.mapLabels||[];
  const pinned=new Set();
  for(const item of labels){
    const place=shapes.find(s=>s.name===item.name&&s.span);
    if(!place||!Number.isFinite(current[place.index])) continue;
    const label=item.name+'  '+f.format(current[place.index]);
    const size=phone?11:13;
    const half=width(label,size)/2+4;
    const px=clamp(place.x+item.x*(right-left)/100,f.pad+half,right-half);
    const py=clamp(place.y+item.y*(bottom-top)/100,top+10,bottom-12);
    f.line(place.x,place.y,px,py,c.ink,1);
    f.dot(place.x,place.y,2,c.ink);
    f.text(label,px,py,size,c.ink,'middle',{halo:5,role:'pin',weight:620});
    taken.push({x:px,y:py,half});
    pinned.add(place.index);
  }
  if(plan.project.options.mapNames===false) return;
  for(const {index,name,x,y,span} of shapes){
    if(pinned.has(index)||!span||!Number.isFinite(current[index])) continue;
    const size=phone&&!f.state.inset?11:13;
    const half=width(name,size)/2+4;
    const py=mix(f.bottom,y,grow);
    if(span<half||x-half<left-edge||x+half>right+edge||py>bottom-11) continue;
    if(taken.some(other=>Math.abs(other.x-x)<other.half+half&&Math.abs(other.y-py)<21)) continue;
    taken.push({x,y:py,half});
    f.text(name,x,py,size,c.ink,'middle',{halo:4,weight:570,role:'place'});
  }
}
