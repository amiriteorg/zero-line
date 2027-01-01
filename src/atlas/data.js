import {threads} from './threads.js';
import {towns} from '../motion/towns.js';
import {route,vector} from './sphere.js';

export const maps={
  globe:'Drag to turn, use arrow keys or press Home to return. Space stops the spin.',
  locator:'Choose a town or longitude, latitude. The closest view spans about 1,000 km. Coastlines are approximate.'
};
export function locate(text){
  const s=String(text).trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  const pair=s.split(/\s*,\s*/);
  if(pair.length===2&&pair.every(Boolean)&&Math.abs(pair[0])<=180&&Math.abs(pair[1])<=90) return pair.map(Number);
  return towns.get(s);
}

export function records({columns,rows},options){
  if(options.kind==='globe'&&columns.map(c=>c.name).join()==='Storm,Year,Wind,Path') return threads({columns,rows},options.kind);
  const find=re=>columns.findIndex(c=>re.test(c.name));
  const lat=find(/^(latitude|lat)$/i),lon=find(/^(longitude|lon|lng)$/i);
  const time=find(/^(time|year|timestamp)$/i);
  const links=/^from$/i.test(columns[0].name)&&/^to$/i.test(columns[1].name);
  const origin=find(/^origin$/i),destination=find(/^destination$/i);
  const tracks=time>0&&lat>0&&lon>0;
  const country=find(/^country$/i);
  const col=columns.findIndex((c,i)=>i>Number(links)&&![lat,lon,time].includes(i)&&c.type==='number');
  const measure=columns[col]??{name:'Place',digits:0};
  const series=[];
  const hidden=new Set(String(options.omit||'').split(',').map(s=>s.trim().toLowerCase()));
  const dates=new Set();
  for(const [i,row] of rows.entries()){
    const name=String(row[0]);
    if(hidden.has(name.toLowerCase())||links&&hidden.has(String(row[1]).toLowerCase())) continue;
    const coords=lat>=0&&lon>=0?[row[lon],row[lat]]:locate(row[origin]||name);
    if(!coords?.every(Number.isFinite)||Math.abs(coords[0])>180||Math.abs(coords[1])>90) return;
    const to=links?locate(row[destination]||row[1]):null;
    if(links&&!to) return;
    const value=col<0?1:row[col];
    if(!Number.isFinite(value)) return;
    const stamp=tracks?row[time]:null;
    if(tracks) dates.add(stamp);
    series.push({name,country:row[country]||name,coords,to,end:links?String(row[1]):null,stamp,values:[value],row:i});
  }
  if(!series.length) return;
  const years=tracks?[...dates].sort((a,b)=>a-b||String(a).localeCompare(String(b))):[null];
  return {kind:options.kind,measure,years,series,tracks,links,unit:measure.unit||''};
}

export function itinerary(plan){
  const {data,project:{options:o,title}}=plan;
  const selected=data.series.find(s=>s.name===o.highlight)||data.series.find(s=>title?.includes(s.name))||data.series[0];
  const home=locate(o.centre)||(selected.to?route(selected.coords,selected.to,.5):selected.coords);
  const dates=new Map(data.years.map((d,i)=>[d,i]));
  const last=new Map();
  let peak=0;
  for(const s of data.series){
    peak=Math.max(peak,Math.abs(s.values[0]));
    s.step=dates.get(s.stamp);
    if(s.to) s.arc=Array.from({length:97},(_,i)=>route(s.coords,s.to,i/96));
    s.xyz=vector(s.coords);
  }
  if(data.tracks){
    for(const s of data.series.slice().sort((a,b)=>a.step-b.step)){
      s.previous=last.get(s.name);
      last.set(s.name,s);
    }
  }
  if(o.kind==='locator'&&!(o.zoom>1)) return {home:[home[0],0],peak:peak||1};
  return {home,peak:peak||1};
}
