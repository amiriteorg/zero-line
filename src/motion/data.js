// Plans retain the source order. The screen, print and film renderers have
// no separate data interpretation, sorting or interpolation rules.
export const kinds={
  climb:'Two or more years, with a nonnegative series for each name.',
  zero:'Two or more years and a measurement per name. Gaps leave a dot out.',
  stream:'Years and two or more nonnegative parts with a positive total each year.',
  lights:'Years and 2–12 nonnegative parts with a positive total each year. Each light is 0.1% of the total. Flights show net change.',
  flow:'A matrix of destinations by source, or From, To, optional Year, Amount. Values must be nonnegative.'
};
export const isMotion=kind=>Object.hasOwn(kinds,kind);

export const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const sum=values=>values.reduce((a,b)=>a+b,0);
export const year=v=>/^\d{4}$/.test(String(v));
export const moving=options=>options.live===true||isMotion(options.kind);
const numeric=c=>c.type==='number'||c.type==='percent';

export function at(values,time){
  const i=Math.floor(time);
  if(i===time) return values[i]??null;
  if(!Number.isFinite(values[i])||!Number.isFinite(values[i+1])) return null;
  return mix(values[i],values[i+1],time-i);
}

// Largest remainder gives exactly one thousand positions, including ties.
export function apportion(parts){
  const total=sum(parts);
  const quotas=parts.map(v=>v/total*1000);
  const counts=quotas.map(Math.floor);
  const order=parts.map((_,i)=>i).sort((a,b)=>(quotas[b]-counts[b])-(quotas[a]-counts[a]));
  const left=1000-sum(counts);
  for(let i=0;i<left;i++) counts[order[i]]++;
  return counts;
}

const weekdays=[
  'monday tuesday wednesday thursday friday saturday sunday',
  'mandag tirsdag onsdag torsdag fredag lørdag søndag',
  'montag dienstag mittwoch donnerstag freitag samstag sonntag',
  'lundi mardi mercredi jeudi vendredi samedi dimanche',
  'lunes martes miércoles jueves viernes sábado domingo'
].map(list=>list.split(' '));

// A heading describes the dimension. The observations tell us whether
// connecting neighbouring points would join one ordered sequence.
export function categoryAxis(first,rows){
  if(first.period==='monthName'||first.type==='date') return true;
  const heading=first.name.trim().toLowerCase();
  const labels=rows.map(r=>String(r[0]).trim().toLowerCase());
  const increasing=values=>values.every((n,i)=>n>=0&&(!i||n>values[i-1]));
  if(/^(weekday|day of week|ugedag|wochentag|jour|día)$/.test(heading)){
    return weekdays.some(days=>increasing(labels.map(s=>days.indexOf(s))));
  }
  if(/^(quarter|kvartal|quartal|trimestre)$/.test(heading)){
    return increasing(labels.map(s=>Number(s.match(/^[qt]?([1-4])$/)?.[1])));
  }
  if(!/^(age|age group|alder|alter|âge|edad|size|størrelse|größe|taille|tamaño)$/.test(heading)) return false;
  const sizes=['xxs','xs','s','m','l','xl','xxl','xxxl'];
  if(increasing(labels.map(s=>sizes.indexOf(s)))) return true;
  let previous=-Infinity;
  for(const label of labels){
    const band=label.match(/^(\d+(?:\.\d+)?)(?:\s*[-–—]\s*(\d+(?:\.\d+)?)|(\+))?$/);
    if(!band||+band[1]<=previous) return false;
    previous=band[3]?Infinity:Number(band[2]??band[1]);
    if(previous<+band[1]) return false;
  }
  return true;
}

export function seriesTable({rows,columns}){
  const fields=columns.map((_,i)=>i).filter(i=>i&&numeric(columns[i]));
  const wide=fields.filter(i=>year(columns[i].name)).sort((a,b)=>columns[a].name-columns[b].name);
  if(categoryAxis(columns[0],rows)) return;
  if(wide.length>=2&&!rows.every(r=>year(r[0]))){
    return {
      years:wide.map(i=>+columns[i].name),
      series:rows.map(r=>({name:String(r[0]),values:wide.map(i=>r[i])})),
      measure:columns[wide[0]]
    };
  }
  if(!fields.length||!rows.every(r=>year(r[0]))) return;
  const sorted=rows.slice().sort((a,b)=>a[0]-b[0]);
  return {
    years:sorted.map(r=>+r[0]),
    series:fields.map(i=>({name:columns[i].name,values:sorted.map(r=>r[i])})),
    measure:columns[fields[0]]
  };
}

function flowTable({rows,columns}){
  if(columns.length<3||columns[0].type!=='text') return;
  if(columns[1].type==='text'&&[3,4].includes(columns.length)){
    const annual=columns.length===4;
    if(rows.some(r=>!r[0]||!r[1]||annual&&!year(r[2])||!(r.at(-1)>=0&&Number.isFinite(r.at(-1))))) return;
    const years=annual?[...new Set(rows.map(r=>+r[2]))].sort((a,b)=>a-b):[null];
    const sources=[...new Set(rows.map(r=>r[0]))];
    const destinations=[...new Set(rows.map(r=>r[1]))];
    const edges=new Map();
    for(const row of rows){
      const from=sources.indexOf(row[0]),to=destinations.indexOf(row[1]);
      const key=from+':'+to;
      if(!edges.has(key)) edges.set(key,{from,to,values:years.map(()=>0)});
      edges.get(key).values[annual?years.indexOf(+row[2]):0]+=row.at(-1);
    }
    const links=[...edges.values()];
    return {years,series:sources.map(name=>({name})),destinations,links,measure:columns.at(-1)};
  }
  if(!columns.slice(1).every(c=>numeric(c)&&!year(c.name))) return;
  if(rows.some(r=>!r[0]||r.slice(1).some(v=>v!==null&&(!Number.isFinite(v)||v<0)))) return;
  const series=columns.slice(1).map(c=>({name:c.name}));
  const links=rows.flatMap((r,to)=>series.map((_,from)=>({from,to,values:[r[from+1]]}))).filter(l=>l.values[0]!==null);
  return {years:[null],series,destinations:rows.map(r=>String(r[0])),links,measure:columns[1]};
}

export function motionData({table,options}){
  const {kind}=options;
  if(!isMotion(kind)) return;
  const data=kind==='flow'?flowTable(table):seriesTable(table);
  if(!data) return;
  const {years,series,measure}=data;
  if(kind==='flow'){
    if(!data.links.some(l=>l.values.some(v=>v>0))) return;
  }else{
    if(years.length<2||new Set(years).size!==years.length||!series.length) return;
    const all=series.flatMap(s=>s.values);
    if(!all.some(Number.isFinite)||kind!=='zero'&&all.some(v=>v<0)) return;
    data.totals=years.map((_,i)=>sum(series.map(s=>s.values[i])));
    if(['lights','stream'].includes(kind)){
      if(series.length<2||kind==='lights'&&series.length>12||
          all.some(v=>!Number.isFinite(v))||data.totals.some(t=>t<=0)) return;
    }
  }
  const percent=options.percent||measure.type==='percent'||table.columns[1]?.name==='Code'&&table.columns[2]?.name.includes('%');
  data.unit=measure.currency||measure.unit||(percent?'%':'');
  data.kind=kind;
  return data;
}

export function choices(table){
  return Object.keys(kinds).filter(kind=>motionData({table,options:{kind}}));
}
