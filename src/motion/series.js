import {orderedLabels} from './years.js';
import {scalePolicy,unit} from '../suggest.js';
import {measures,rowFormats} from '../numbers.js';
import {horizontal} from '../time.js';
import {domain} from '../layout.js';
import {seriesTable,year} from './data.js';

export const types={
  lines:'Lines',area:'Area',small:'Small multiples',bars:'Bars',grouped:'Paired bars',
  vertical:'Columns',clusters:'Grouped columns',columns:'Stacked columns',stacked:'Stacked bars',
  arrows:'Arrows',dots:'Connected dots',scatter:'Scatter plot',map:'Map',table:'Reader table'
};

export function coordinates(table,fields){
  const {columns,rows}=table;
  const annual=rows.every(r=>year(r[0]))&&new Set(rows.map(r=>r[0])).size===rows.length;
  const time=annual?{i:0}:fields.find(c=>rows.every(r=>year(r[c.i]))&&/^(year|år|jahr|année|año)$/i.test(c.name));
  const xy=fields.filter(c=>c!==time);
  if(xy.length<2) return;
  const years=time?[...new Set(rows.map(r=>+r[time.i]))].sort((a,b)=>a-b):[null];
  // Three or more equally spaced observations establish a reporting
  // interval. In irregular annual series, preserve each missing year.
  const regular=years.length>=3&&years.every((y,i)=>y===years[0]+i*(years[1]-years[0]));
  if(time&&!regular&&years.at(-1)-years[0]+1>years.length){
    const first=years[0],count=years.at(-1)-first+1;
    years.splice(0,years.length,...Array.from({length:count},(_,i)=>first+i));
  }
  const grouped=new Map();
  for(const [i,row] of rows.entries()){
    const name=annual?xy[1].name:String(row[0]);
    const key=time?name:i;
    if(!grouped.has(key)) grouped.set(key,{name,rows:years.map(()=>null),points:years.map(()=>null),values:years.map(()=>null)});
    const item=grouped.get(key);
    const k=time?years.indexOf(+row[time.i]):0;
    const [x,y,z]=xy.map(c=>row[c.i]);
    if(!Number.isFinite(x)||!Number.isFinite(y)) continue;
    item.rows[k]=i;
    item.points[k]=[x,y,Math.max(0,z??1)];
    item.values[k]=y;
  }
  const series=[...grouped.values()];
  const all=series.flatMap(s=>s.points).filter(Boolean);
  if(!all.length) return;
  return {years,series,xy,measure:xy[1],xScale:domain(all.map(p=>p[0]),true),maxArea:Math.max(1,...all.map(p=>p[2]))};
}

function rowsAsSeries(table,fields,metric){
  const {rows}=table;
  const column=fields.find(c=>c.i===metric)||fields.at(-1);
  const axis=horizontal(table);
  const name=j=>axis.dates?table.rawRows?.[j]?.[0]||axis.label(j):String(rows[j][0]);
  const series=rows.map((r,j)=>({name:name(j),values:[r[column.i]],row:j,parts:fields.map(c=>r[c.i])}));
  if(axis.time) series.sort((a,b)=>axis.at(a.row)-axis.at(b.row));
  return {years:[null],series,measure:column,chronological:axis.time||orderedLabels(table)};
}

function lines(table,fields){
  const axis=horizontal(table);
  const order=table.rows.map((_,j)=>j).sort((a,b)=>axis.at(a)-axis.at(b));
  const series=fields.map(c=>({name:c.name,column:c.i,values:order.map(j=>table.rows[j][c.i])}));
  return {years:[null],order,labels:order.map(j=>axis.dates&&table.rawRows?.[j]?.[0]||axis.label(j)),positions:order.map(axis.at),series,measure:fields[0]};
}

export function ordinary({options,table}){
  const {kind}=options;
  if(!Object.hasOwn(types,kind)) return;
  const {columns,rows}=table;
  const {lines:fields,interval,percent}=measures({table,options});
  const all=columns.map((c,i)=>({...c,i})).filter(c=>c.i&&['number','percent'].includes(c.type));
  if(!all.length) return;
  const timeline=seriesTable(table);
  const wide=timeline&&!rows.every(r=>year(r[0]))&&columns.some(c=>year(c.name));
  const annual=timeline?.years.length>=2&&new Set(timeline.years).size===timeline.years.length;
  const list=['lines','area','small'].includes(kind);
  const compare=['arrows','dots','grouped'].includes(kind);
  let data;
  if(kind==='scatter') data=coordinates(table,all);
  else if(annual&&wide&&['columns','clusters','stacked'].includes(kind)){
    // The year headings are observations. Only names may form the parts
    // of a total, even if measurements precede the year columns.
    const {years,series,measure}=timeline;
    const categories=series.map(({name},j)=>({name,i:j+1}));
    const steps=years.map((year,k)=>{
      const parts=series.map(s=>s.values[k]);
      return {name:String(year),parts,values:[parts[0]]};
    });
    data={years,series:steps,measure,fields:categories,fieldsFromRows:true};
  }else if(annual&&(list||['bars','map','vertical','table'].includes(kind)||compare)){
    data=timeline;
    if(!wide){
      data.order=rows.map((_,j)=>j).sort((a,b)=>rows[a][0]-rows[b][0]);
      const selected=new Set(fields.map(c=>c.i));
      data.series=data.series.filter((s,i)=>selected.has(all[i].i));
      data.series.forEach((s,i)=>s.column=fields[i].i);
      data.measure=fields[0];
    }
    data.labels=data.years.map(String);
    data.positions=data.years.map(y=>(y-data.years[0])/(data.years.at(-1)-data.years[0]));
  }else if(list&&fields.length) data=lines(table,fields);
  else if(compare&&fields.length>=2){
    data=rowsAsSeries(table,fields);
    data.series.forEach(s=>s.values=s.parts.slice(0,2));
    data.labels=fields.slice(0,2).map(c=>c.name);
  }else if(fields.length){
    data=rowsAsSeries(table,fields,kind==='map'?fields[0].i:options.metric);
    if(['columns','clusters','stacked'].includes(kind)&&rows.every(r=>year(r[0]))){
      data.years=rows.map(row=>Number(row[0]));
      data.series.sort((a,b)=>Number(a.name)-Number(b.name));
      data.years.sort((a,b)=>a-b);
    }
  }
  if(!data?.series.length||!data.measure) return;
  if(compare&&!data.series.some(s=>s.values.length>=2)) return;
  if(compare&&!data.labels) data.labels=fields.map(c=>c.name);
  if(!list&&!annual&&kind==='bars'&&options.first20){
    data.series.sort((a,b)=>b.values[0]-a.values[0]);
    data.series=data.series.slice(0,20);
  }
  const share=percent||wide&&columns[2]?.name.includes('%');
  data.unit=unit(data.measure)||(share?'%':'');
  const displayed=wide?all.filter(c=>year(c.name)):fields;
  const one=['scatter','table','map'].includes(kind)||!annual&&['bars','vertical'].includes(kind);
  data.digits=one?data.measure.digits:Math.max(0,...displayed.map(c=>c.digits||0));
  if(annual&&data===timeline&&wide){
    const formats=rowFormats({table,options});
    if(formats){
      data.series.forEach((s,i)=>Object.assign(s,formats[i]));
      data.unit=formats.every(s=>s.unit===formats[0].unit)?formats[0].unit:'';
    }
  }
  if(kind==='small'||kind==='table'&&annual){
    const policy=scalePolicy(table);
    if(policy.units||policy.time&&policy.apart){
      data.independent=true;
      for(const [i,s] of data.series.entries()){
        s.scale=domain(s.values);
        s.unit??=policy.symbols[i]||(!policy.units&&percent?'%':'');
        s.digits??=columns[s.column]?.digits??data.digits;
      }
    }
  }
  data.interval=interval;
  data.fields??=fields;
  data.kind=kind;
  return data;
}
