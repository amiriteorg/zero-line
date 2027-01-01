import {towns} from './towns.js';
import {unit,unitKey} from '../unit-names.js';
import {categoryAxis,orderedLabels,seriesTable,year} from './years.js';

export const special={
  distribution:'Use at least three observations of one measurement, with names in the first column.',
  rank:'Use at least two names and three complete years of one measurement. Season positions keep first place on top. Other values rank from largest to smallest.',
  waterfall:'Use steps and a signed change column. An optional closing balance must match the sum.',
  pyramid:'Use increasing age bands, Men and Women, and an optional Year. Include every band for each year.',
  places:'Use a city and a nonnegative amount. For towns outside the list add Latitude and Longitude.'
};

export const titles={seats:'Parliament',cycle:'Year circle',radial:'Circular bars',locator:'Map of a place',rank:'Rank over time',pyramid:'Population pyramid',places:'Map of places'};
const numeric=c=>['number','percent'].includes(c.type);
const key=s=>String(s??'').trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const unique=labels=>labels.every(Boolean)&&new Set(labels).size===labels.length;
const compatible=fields=>new Set(fields.map(c=>unitKey(unit(c))||unit(c))).size===1;

function positions(table){
  if(!/^(season|round|matchday)$/i.test(table.columns[0].name)) return false;
  return table.rows.every(row=>{
    const values=row.slice(1);
    return values.includes(1)&&values.every(v=>Number.isInteger(v)&&v>0&&v<=100);
  });
}

function ranks(table){
  const series=seriesTable(table);
  if(!series||series.series.length<2||series.years.length<3||!unique(series.years)) return;
  if(!unique(series.series.map(s=>key(s.name)))||series.series.some(s=>!s.values.every(Number.isFinite))) return;
  const fields=table.columns.slice(1).filter(numeric);
  if(!compatible(fields)||new Set(table.rowMeasures?.filter(Boolean)).size>1) return;
  if(positions(table)) return {...series,measure:{name:'Rank',digits:0}};
  const standings=series.years.map((_,i)=>{
    const sorted=series.series.map(s=>s.values[i]).sort((a,b)=>b-a);
    return new Map(sorted.map((v,j)=>[v,j+1]).reverse());
  });
  for(const s of series.series) s.values=s.values.map((v,i)=>standings[i].get(v));
  return {...series,measure:{name:'Rank',digits:0}};
}

// A running sum needs an additive quantity. Check both the heading and
// the parsed unit, since a percent sign can occur in either place.
function additive(measure){
  const label=measure.name+' '+unit(measure);
  if(measure.type==='percent'||/[%‰°/]|\bK\b/.test(label)) return false;
  return !/\b(percent(age)?s?|pct|rates?|per|ratios?|shares?|averages?|avg|mean|median|index(es)?|indices|temp(erature)?s?|celsius|fahrenheit|kelvin|ppm|ppb|procent|andel|indeks|gennemsnit|temperatur|taux|durchschnitt|porcentaje)\b/i.test(label);
}

function observations({columns,rows},kind,options){
  const fields=columns.slice(1).filter(numeric);
  const measure=fields[0];
  if(fields.length!==1||rows.length<3||!rows.every(r=>Number.isFinite(r[columns.indexOf(measure)]))) return;
  const series=rows.map(r=>({name:String(r[0]),values:[r[columns.indexOf(measure)]]}));
  const data={series,years:[null],measure};
  if(kind==='distribution') return data;
  if(!additive(measure)||options.percent) return;
  if(columns.length!==2||!(/^(step|item|component|transaction|movement)$/i.test(columns[0].name)||
    /^(change|delta|net|balance|amount change)\b/i.test(measure.name))) return;
  let balance=0;
  data.checks=[];
  for(const [i,s] of series.entries()){
    const amount=s.values[0];
    const equal=Math.abs(amount-balance)<=1e-10*Math.max(1,Math.abs(balance));
    const named=/^(sub[ -]?)?(total|end|closing|final)( balance)?$/i.test(s.name);
    if(i&&named&&!equal) return;
    if(i&&equal){
      const add=options.addChanges?.includes(i)&&!named;
      if(!named) data.checks.push({i,name:s.name,add});
      if(!add){
        s.start=0;
        s.finish=balance;
        s.subtotal=true;
        continue;
      }
    }
    s.start=balance;
    balance+=amount;
    s.finish=balance;
  }
  if(!series.at(-1).subtotal) series.push({name:'Total',start:0,finish:balance,values:[balance]});
  return data;
}

export function localEurope(series){
  return series.every(({coords:[lon,lat]})=>lon>=-25&&lon<=35&&lat>=36&&lat<=70);
}

function paired({columns,rows},kind){
  const pyramid=kind==='pyramid';
  const names=columns.map(c=>key(c.name));
  const when=names.indexOf('year',1);
  const years=when<0?[null]:[...new Set(rows.map(r=>Number(r[when])))].sort((a,b)=>a-b);
  if(when>0&&!years.every(year)) return;
  const a=names.findIndex(s=>pyramid?/^(men|male|males)$/.test(s):/^(longitude|lon|lng)$/.test(s));
  const b=names.findIndex(s=>pyramid?/^(women|female|females)$/.test(s):/^(latitude|lat)$/.test(s));
  const fields=columns.filter((_,i)=>i&&![when,a,b].includes(i));
  if((a<0)!==(b<0)) return;
  if(pyramid){
    if(a<1||b<1||fields.length||!compatible([columns[a],columns[b]])||!/^age( group| band)?$/.test(names[0])) return;
  }else if(fields.length!==1||!numeric(fields[0])||a<0&&!/^(city|town|place|location)$/.test(names[0])) return;
  const measure=pyramid?columns[a]:fields[0];
  const grouped=new Map();
  for(const r of rows){
    const name=String(r[0]??'').trim();
    if(!name) return;
    if(!grouped.has(name)) grouped.set(name,{name,values:years.map(()=>null),other:years.map(()=>null)});
    const s=grouped.get(name);
    const i=when<0?0:years.indexOf(+r[when]);
    const v=r[columns.indexOf(measure)];
    if(s.values[i]!=null||!Number.isFinite(v)||v<0) return;
    s.values[i]=v;
    if(pyramid){
      if(!Number.isFinite(r[b])||r[b]<0) return;
      s.other[i]=r[b];
    }else{
      const coords=a<0?towns.get(key(name)):[r[a],r[b]];
      if(!coords?.every(Number.isFinite)||Math.abs(coords[0])>180||Math.abs(coords[1])>90) return;
      if(s.coords&&String(s.coords)!==String(coords)) return;
      s.coords=coords;
    }
  }
  const series=[...grouped.values()];
  if(pyramid&&(series.length<2||!categoryAxis({name:'Age'},series.map(s=>[s.name]))||!series.every(s=>/^\d/.test(s.name)))) return;
  if(series.some(s=>s.values.includes(null))) return;
  const peak=Math.max(0,...series.flatMap(s=>pyramid?[...s.values,...s.other]:s.values));
  if(peak>0) return {years,series,measure,peak};
}

export function specialData(table,kind,options={}){
  if(kind==='rank') return ranks(table);
  if(kind==='places'||kind==='pyramid') return paired(table,kind);
  return observations(table,kind,options);
}

export function missingTowns({columns,rows}){
  const measures=columns.slice(1).filter(c=>numeric(c)&&key(c.name)!=='year');
  if(measures.length!==1) return [];
  if(!/^(city|town|place|location)$/i.test(columns[0].name)||columns.some(c=>/^(lon|lng|longitude)$/i.test(c.name))) return [];
  return [...new Set(rows.map(r=>r[0]).filter(name=>!towns.has(key(name))))];
}

function running(data){
  // Two equal purchases alone are not evidence of a balance.
  return data.series.some((s,i)=>s.subtotal&&i>=2);
}

function anonymous(table){
  const names=table.rows.map(r=>String(r[0]));
  const heading=key(table.columns[0].name);
  if(table.columns[0].type==='date'||names.every(year)) return false;
  const sample=/^(sample|observation|trial|reading|specimen|measurement|test|person|worker|respondent|employee|record)$/.test(heading);
  if(sample&&names.every(s=>/^\d+$/.test(s))) return true;
  if(orderedLabels(table)||/^(town|city|place|country|region|station|location|year|date)$/.test(heading)) return false;
  if(names.every(s=>/^(worker|sample|person|trial|employee|record|respondent|observation)\s*#?\d+$/i.test(s))) return true;
  // A sequence of sample codes A, B, C ... can stand for replicates.
  // Three or four named readings are still easier to compare directly.
  if(sample&&names.length>=6&&names.every((s,i)=>s===String.fromCharCode(65+i))) return true;
  if(names.length<20) return false;
  const prefixes=new Set(names.map(s=>s.replace(/\s*\d+$/,'')));
  return sample||prefixes.size<=2;
}

export function recommend(table){
  const label=key(table.columns[0].name);
  for(const kind of ['pyramid','places','waterfall','rank','distribution']){
    if(kind==='rank'&&!positions(table)&&!/^(team|player|club|school|contestant|league|athlete)$/.test(label)) continue;
    if(kind==='distribution'&&!anonymous(table)) continue;
    const data=specialData(table,kind);
    if(!data||kind==='waterfall'&&!running(data)) continue;
    return [kind,special[kind]];
  }
}
