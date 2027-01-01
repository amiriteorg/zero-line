export const year=v=>/^\d{4}$/.test(String(v));
const numeric=c=>c.type==='number'||c.type==='percent';

const weekdays=[
  'monday tuesday wednesday thursday friday saturday sunday',
  'mandag tirsdag onsdag torsdag fredag lørdag søndag',
  'montag dienstag mittwoch donnerstag freitag samstag sonntag',
  'lundi mardi mercredi jeudi vendredi samedi dimanche',
  'lunes martes miércoles jueves viernes sábado domingo'
].map(list=>list.split(' '));

// Labels such as 00 and 02 are names even when they sort numerically.
export function orderedLabels({columns,rows}){
  const first=columns[0];
  if(first.period==='monthName') return true;
  if(first.type==='date'||rows.length<2) return false;
  const labels=rows.map(r=>String(r[0]).trim());
  if(labels.every(year)) return false;
  if(labels.every(s=>/^[+-]?\d+(?:\.\d+)?$/.test(s))){
    return labels.every((s,i)=>!i||Number(s)>Number(labels[i-1]));
  }
  if(/^(school year|academic year)$/i.test(first.name)){
    const start=labels.map(s=>Number(s.match(/^(?:year\s*)?(\d+)(?:[–/-]\d+)?$/i)?.[1]));
    return start.every((s,i)=>Number.isFinite(s)&&(!i||s>start[i-1]));
  }
  return categoryAxis(first,rows);
}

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
