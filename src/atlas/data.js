import {points} from './countries.js';
import {extent,tour,hidden} from './framing.js';
import {camera,distance,route,vector} from './sphere.js';
import {threads} from './threads.js';
import {towns} from '../motion/towns.js';

export const maps={
  globe:'Drag to turn, use arrow keys or press Home to return. Space stops the spin.',
  locator:'Choose a town or longitude, latitude. Coastlines are approximate.'
};
const key=text=>String(text).trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const countries=new Map();
for(const entry of points.split('\n')){
  const [names,location]=entry.split(':');
  const coords=location.split(',').map(Number);
  for(const name of names.split('|')) countries.set(key(name),coords);
}

export function locate(text){
  const s=key(text);
  const pair=s.split(/\s*,\s*/);
  if(pair.length===2&&pair.every(Boolean)&&Math.abs(pair[0])<=180&&Math.abs(pair[1])<=90) return pair.map(Number);
  return towns.get(s)||countries.get(s);
}

export function records({columns,rows},options){
  if(options.kind==='globe'&&columns.map(c=>c.name).join()==='Storm,Year,Wind,Path') return threads({columns,rows},options.kind);
  const find=re=>columns.findIndex(c=>re.test(c.name));
  const lat=find(/^(latitude|lat)$/i),lon=find(/^(longitude|lon|lng)$/i);
  const time=find(/^(time|year|timestamp)$/i);
  const links=lat<0&&lon<0&&columns.length>=3&&columns[0].type==='text'&&columns[1].type==='text'&&
    columns.slice(2).some(c=>c.type==='number');
  const origin=find(/^origin$/i),destination=find(/^destination$/i);
  const tracks=time>=0&&lat>0&&lon>0;
  const country=find(/^country$/i);
  const col=columns.findIndex((c,i)=>i>Number(links)&&![lat,lon,time].includes(i)&&c.type==='number');
  const measure=columns[col]??{name:'Place',digits:0};
  const series=[];
  const hidden=new Set(String(options.omit||'').split(',').map(s=>s.trim().toLowerCase()));
  const dates=new Set();
  for(const [i,row] of rows.entries()){
    const name=tracks&&time===0?'Track':String(row[0]);
    if(hidden.has(name.toLowerCase())||links&&hidden.has(String(row[1]).toLowerCase())) continue;
    const coords=lat>=0&&lon>=0?[row[lon],row[lat]]:locate(links&&row[origin]||name);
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

export function mapSuggestion(table){
  const data=records(table,{kind:'locator'});
  if(!data) return;
  if(data.tracks) return ['locator','Follow the track in time order.'];
  if(data.links){
    if(data.series.some(s=>distance(s.coords,s.to)>5000)) return ['globe','Follow long journeys around the Earth.'];
    return ['locator','Arrows connect the two places in each row.'];
  }
  if(data.series.some(s=>s.values[0]<0)) return ['locator','Two colours separate positive and negative values.'];
}

export function clock(stamp){
  return String(stamp).match(/T(\d\d:\d\d)/)?.[1]??String(stamp);
}

export function itinerary(plan){
  const {data,project:{options:o,title}}=plan;
  const selected=data.series.find(s=>s.name===o.highlight)||data.series.find(s=>title?.includes(s.name))||data.series[0];
  const centre=locate(o.centre);
  const dates=new Map(data.years.map((d,i)=>[d,i]));
  const last=new Map();
  let peak=0,low=Infinity,high=-Infinity;
  for(const s of data.series){
    peak=Math.max(peak,Math.abs(s.values[0]));
    s.step=dates.get(s.stamp);
    low=Math.min(low,s.values[0]);
    high=Math.max(high,s.values[0]);
    if(s.to){
      s.arc=Array.from({length:97},(_,i)=>route(s.coords,s.to,i/96));
      s.finish=vector(s.to);
    }
    s.xyz=vector(s.coords);
  }
  if(data.tracks){
    for(const s of data.series.slice().sort((a,b)=>a.step-b.step)){
      s.previous=last.get(s.name);
      last.set(s.name,s);
    }
  }
  const fit=o.kind==='locator'&&!o.zoom&&!centre?extent(data.series):null;
  const visit=data.links&&o.kind==='globe';
  const home=centre||fit?.centre||(visit?tour(data.series):selected.coords);
  let stops;
  if(visit){
    const view=camera(home);
    const far=data.series.filter(s=>hidden(s,view));
    if(far.length){
      stops=[home,...far.map(s=>s.arc[48]),home];
      data.years=stops.map(()=>null);
    }
  }
  return {home,fit,stops,low,high,peak:peak||1};
}
