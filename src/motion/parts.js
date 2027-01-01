import {monthIndex} from '../calendar.js';

const slices='Use two to six amounts of the same kind or shares of a whole.';
export const circles={
  pie:slices,
  ring:slices,
  seats:'Enter one whole seat count per group, in seating order.',
  cycle:'One column per year. Start with January and give twelve months or a daily calendar.',
  radial:'Use twelve months or twenty-four hours in order, and one value column.'
};
export const radialNote='Distance from the centre increases linearly with the value. The solid circle marks zero. Negative values fall inside it.';

export function sharePrecision(table){
  return table.precision||table.rows.map((r,i)=>{
    const text=table.rawRows?.[i]?.[1]??String(r[1]);
    return text.match(/[.,](\d+)\s*%?\s*$/)?.[1].length||0;
  });
}

export function circularData(table,kind){
  const {columns,rows}=table;
  const count=rows.length;
  const measure=columns[1];
  const colours=kind==='seats'&&columns.length===3&&/^colou?r$/i.test(columns[2].name);
  if(!measure||columns.slice(1,colours?2:undefined).some(c=>!['number','percent'].includes(c.type))) return;
  if(kind==='cycle'||kind==='radial'){
    if(kind==='radial'&&(columns.length!==2||![12,24].includes(count))) return;
    if(kind==='cycle'&&![12,365,366].includes(count)) return;
    if(count===12&&!rows.every(([m],i)=>monthIndex(m)===i||+m===i+1)) return;
    if(count===24&&!rows.every(([h],i)=>Number(String(h).split(':')[0])===i)) return;
    const series=columns.slice(1).map((c,j)=>({name:c.name,column:j+1,values:rows.map(r=>r[j+1])}));
    if(!series.some(s=>s.values.some(Number.isFinite))) return;
    return {kind,series,measure,years:[null],unit:measure.unit||'',count};
  }
  if(columns.length!==2&&!colours||rows.some(r=>!r[0]||!Number.isFinite(r[1])||r[1]<0)) return;
  const total=rows.reduce((n,r)=>n+r[1],0);
  const shares=measure.type==='percent'||/share|percent|%|andel|procent/i.test(measure.name);
  if(kind==='seats'){
    if(!/^seats?$/i.test(measure.name)||!total||total>5000||rows.some(r=>!Number.isInteger(r[1]))) return;
  }else{
    if(count<2||count>6||!total||columns[0].type==='date'||/^(year|år|jahr|année|año)$/i.test(columns[0].name)) return;
    if(!shares&&/average|mean|rate|temperature|ratio|per person|age in years/i.test(measure.name)) return;
    // Individual earnings are observations. Income sources in a budget
    // can still be parts of a single total.
    if(!shares&&/income|salary/i.test(measure.name)&&/^(name|person|worker|employee)$/i.test(columns[0].name)) return;
    if(shares){
      // Half-up rounding includes the lower endpoint and excludes the upper.
      const error=sharePrecision(table).reduce((sum,d)=>sum+.5*10**-d,0);
      if(total+error<=100+1e-10||total-error>100+1e-10) return;
    }
  }
  const series=rows.map(([name,v,color],row)=>({name:String(name),values:[v],row,color}));
  const unit=shares?'%':measure.unit||measure.currency||'';
  return {kind,series,measure,years:[null],total,unit,rounded:shares&&Math.abs(total-100)>1e-8};
}
