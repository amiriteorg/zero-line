import {placeNames} from './places.js';
import {language,labels as translated} from './language.js';
import {escapeHTML as esc} from './data.js';
import {round} from './layout.js';
import {key} from './bars.js';

const aliases=new Map([['uk','gbr'],['czech republic','cze'],['macedonia','mkd'],['xkx','kos'],['bosnia herzegovina','bih']]);
const norm=value=>String(value??'').trim().toLowerCase();
export const nameOf=f=>f.properties.NAME_LONG||f.properties.NAME||f.properties.name||f.properties.id||f.id;
export function validAreas(features){
  if(!Array.isArray(features)||!features.length) return false;
  return features.every(f=>{
    const g=f?.geometry;
    if(!f?.properties||!nameOf(f)||!['Polygon','MultiPolygon'].includes(g?.type)||!Array.isArray(g.coordinates)) return false;
    const rings=g.type==='Polygon'?g.coordinates:g.coordinates.flat();
    return rings.length&&rings.every(r=>Array.isArray(r)&&r.length>=4&&r.every(p=>
      Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90));
  });
}
export function match(features,rows,o){
  const values=new Map();
  const missing=[];
  for(const [name,v] of rows){
    const query=norm(o.matches?.[name]||name);
    const f=features.find(f=>{
      const p=f.properties;
      return [nameOf(f),p.NAME,p.ADM0_A3,p.ISO_A3_EH,p.ISO_A2_EH].map(norm).includes(aliases.get(query)||query);
    });
    if(f) values.set(f,[name,v]);
    else missing.push(String(name));
  }
  return {values,missing};
}

// Lambert azimuthal equal area, centred on Europe. The global and
// user-supplied views use a cylindrical equal-area projection.
export function project([lon,lat],europe){
  const rad=Math.PI/180;
  const phi=lat*rad;
  if(!europe) return [lon*rad*.8,-Math.sin(phi)/.8];
  const d=(lon-14)*rad,center=53*rad;
  const a=Math.sin(center),b=Math.cos(center),c=Math.sin(phi),f=Math.cos(phi);
  const k=Math.sqrt(2/(1+a*c+b*f*Math.cos(d)));
  return [k*f*Math.sin(d),k*(a*f*Math.cos(d)-b*c)];
}

export function breaks(o,data){
  const sorted=data.filter(Number.isFinite).sort((a,b)=>a-b);
  if(o.method==='custom'&&o.limits){
    const values=String(o.limits).split(',').map(Number);
    if(values.length===4&&values.every((v,i)=>Number.isFinite(v)&&(!i||v>values[i-1]))) return values;
  }
  if(o.method==='equal'&&sorted.length>=5) return [1,2,3,4].map(i=>sorted[Math.floor(sorted.length*i/5)]);
  const min=Math.min(sorted[0]||0,0);
  const span=(sorted.at(-1)||1)-min;
  const step=span>0&&span<5?span/5:Math.max(1,Math.ceil(span/25))*5;
  return [1,2,3,4].map(i=>+(min+i*step).toPrecision(12));
}

export function map(ctx){
  const {w,pad,o,rows,options,unit,add,bg,muted,dark}=ctx;
  const features=options.features||[];
  const {values}=match(features,rows,o);
  const europe=!o.region||o.region==='europe';
  const colors=dark?['#305377','#427cad','#68aacf','#97d4e5','#defaff']:['#d8eaf3','#92c5dd','#4692be','#145e91','#072e51'];
  const limits=breaks(o,rows.map(r=>r[1]));
  const labels=['< '+ctx.number(limits[0]),...limits.slice(1).map((v,i)=>ctx.number(limits[i])+'–<'+ctx.number(v)),'≥ '+ctx.number(limits[3])];
  const id='map'+w+(dark?'d':'l');
  const stripe='url(#'+id+'missing)';
  add(`<defs><pattern id="${id}missing" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="${bg}"/><path d="M0 5L5 0" stroke="${muted}" stroke-width=".65" opacity=".65"/></pattern></defs>`);
  const top=key(ctx,[...labels.map((s,i)=>[s,colors[i]]),[translated(language(ctx.project)).missing,stripe]]);
  const bounds=europe?[-.385,-.36,.385,.36]:[-Math.PI*.8,-1.25,Math.PI*.8,1.25];
  const data=features.map(f=>{
    const g=f.geometry;
    const rings=g.type==='Polygon'?g.coordinates:g.coordinates.flat();
    return {f,rings:rings.map(r=>r.map(pt=>project(pt,europe)))};
  });
  if(o.region==='custom'){
    bounds.splice(0,4,Infinity,Infinity,-Infinity,-Infinity);
    for(const {rings} of data) for(const ring of rings) for(const [x,y] of ring){
      bounds[0]=Math.min(bounds[0],x);
      bounds[1]=Math.min(bounds[1],y);
      bounds[2]=Math.max(bounds[2],x);
      bounds[3]=Math.max(bounds[3],y);
    }
  }
  const [l,t,r,b]=bounds;
  const scale=(w-2*pad)/Math.max(r-l,(b-t)*.65,.000001);
  const height=Math.ceil((b-t)*scale);
  add(`<clipPath id="${id}crop"><rect x="${pad}" y="${top}" width="${w-2*pad}" height="${height}"/></clipPath><g clip-path="url(#${id}crop)">`);
  const candidates=[];
  let first=true;
  for(const {f,rings} of data){
    const [label,value]=values.get(f)||[nameOf(f),null];
    const valid=Number.isFinite(value);
    const fill=valid?colors[limits.filter(v=>value>=v).length]:stripe;
    const path=rings.filter(ring=>ring.some(([x,y])=>x>=l&&x<=r&&y>=t&&y<=b)).map(ring=>
      'M'+ring.map(([x,y])=>[round(pad+(x-l)*scale),round(top+(y-t)*scale)]).join('L')+'Z').join('');
    if(!path) continue;
    if(o.mapNames&&valid){
      const pixels=rings.map(ring=>ring.map(([x,y])=>[pad+(x-l)*scale,top+(y-t)*scale]));
      candidates.push({name:label,rings:pixels});
    }
    const title=esc(label+', '+(valid?ctx.value(value,1):translated(language(ctx.project)).missing.toLowerCase()));
    add(`<path data-value="${valid?value:''}" data-region="${esc(label)}" tabindex="${first?0:-1}" aria-label="${title}" d="${path}" fill="${fill}" fill-rule="evenodd" stroke="${bg}" stroke-width=".65"><title>${title}</title></path>`);
    first=false;
  }
  add('</g>');
  if(o.mapNames) placeNames(ctx,candidates,top,top+height);
  return top+height;
}

export function listenMap(root,project){
  const regions=[...root.querySelectorAll('[data-region]')];
  const output=document.createElement('output');
  output.className='map-readout';
  output.textContent=translated(language(project)).point;
  root.append(output);
  regions.forEach((region,i)=>{
    const read=()=>output.textContent=region.getAttribute('aria-label');
    region.onpointerenter=region.onfocus=region.onclick=read;
    region.onkeydown=e=>{
      if(!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const direction=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
      const next=regions[(i+direction+regions.length)%regions.length];
      region.setAttribute('tabindex','-1');
      next.setAttribute('tabindex','0');
      next.focus();
    };
  });
}
