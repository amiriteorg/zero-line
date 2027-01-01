import {vector,globeRing} from './sphere.js';
const cache=new WeakMap();

function unpack({points,names}){
  const bytes=atob(points);
  let i=0;
  function read(){
    let n=0,shift=0,b;
    do{
      b=bytes.charCodeAt(i++);
      n|=(b&127)<<shift;
      shift+=7;
    }while(b&128);
    return n;
  }
  function delta(){
    const n=read();
    return ((n>>>1)^-(n&1))/1000;
  }
  return [...names,null].map(name=>{
    const rings=Array.from({length:read()},()=>{
      let x=0,y=0;
      return Array.from({length:read()},()=>[x+=delta(),y+=delta()]);
    });
    return {name,rings};
  });
}
function terrain(data){
  if(!cache.has(data)){
    const parts=Array.isArray(data)?data.map(({properties,geometry:g})=>({
      name:properties.NAME,rings:g.type==='Polygon'?g.coordinates:g.coordinates.flat()
    })):unpack(data);
    for(const part of parts) part.xyz=part.rings.map(r=>r.map(vector));
    cache.set(data,parts);
  }
  return cache.get(data);
}
function crop(ring,i,edge,sign){
  const out=[];
  let a=ring.at(-1);
  for(const b of ring){
    const keep=(b[i]-edge)*sign>=0;
    if(keep!==((a[i]-edge)*sign>=0)){
      const t=(edge-a[i])/(b[i]-a[i]);
      out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
    if(keep) out.push(b);
    a=b;
  }
  return out;
}
export function clip(points,[l,t,r,b]){
  return crop(crop(crop(crop(points,0,l,1),0,r,-1),1,t,1),1,b,-1);
}

export function polygon(ring,map,xyz){
  if(map.globe) return [globeRing(xyz||ring.map(vector),map.view).map(map.pixel)];
  const flat=ring.map(map.flat);
  // Unwrap across the antimeridian and clip each visible world copy.
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<flat.length;i++){
    const p=flat[i];
    if(i) p[0]+=Math.round((flat[i-1][0]-p[0])/map.period)*map.period;
    lo=Math.min(lo,p[0]);
    hi=Math.max(hi,p[0]);
  }
  const rings=[];
  for(let k=Math.ceil((map.box[0]-hi)/map.period);k<=(map.box[2]-lo)/map.period;k++){
    const pts=k?flat.map(([x,y])=>[x+map.period*k,y]):flat;
    if(pts.length>1&&Math.abs(pts.at(-1)[0]-pts[0][0])>map.period*.95){
      const edge=ring[0][1]>0?map.box[1]:map.box[3];
      pts.push([pts.at(-1)[0],edge],[pts[0][0],edge]);
    }
    rings.push(clip(pts,map.box));
  }
  return rings;
}

export function land(f,map){
  const {fine,coarse}=f.plan.project.features||{};
  const data=map.moving?coarse:fine||coarse;
  if(!data) return;
  const options=f.plan.project.options;
  const shades=new Map(f.data.series.map(s=>[s.country,s.values[0]]));
  const layers=terrain(data).slice();
  for(const {properties,geometry:g} of options.geo||[]){
    layers.push({name:properties.name||properties.NAME,custom:true,rings:g.type==='Polygon'?g.coordinates:g.coordinates.flat()});
  }
  for(const part of layers){
    const rings=part.rings.flatMap((r,i)=>polygon(r,map,part.xyz?.[i])).filter(r=>r.length>=3);
    if(!rings.length) continue;
    const v=shades.get(part.name);
    const shade=options.shadeCountries&&v!=null;
    const fill=part.custom||shade?f.c.blue:part.name?map.soil:map.sea;
    const opacity=part.custom?.4:shade?.3+.7*Math.abs(v)/f.plan.atlas.peak:1;
    f.items.push({type:'region',name:part.name||'Lakes',role:part.custom?'area':part.name?'land':'lake',
      rings,fill,opacity,stroke:part.custom?f.c.blue:map.sea,size:part.custom?1.5:.55,base:0,grow:1});
  }
}
