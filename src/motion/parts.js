import {monthIndex} from '../calendar.js';

export const circles={
  pie:'Use two to six nonnegative shares that add up to 100%. Otherwise choose bars.',
  ring:'Use two to six nonnegative shares that add up to 100%. Otherwise choose bars.',
  seats:'Enter one whole seat count per group, in seating order.',
  cycle:'One column per year. Start with January and give twelve months or a daily calendar.',
  radial:'Use twelve months or twenty-four hours in order, and one value column.'
};
export const radialNote='Distance from the centre increases linearly with the value. The solid circle marks zero. Negative values fall inside it.';

export function circularData({columns,rows},kind){
  const count=rows.length;
  const measure=columns[1];
  if(!measure||columns.slice(1).some(c=>!['number','percent'].includes(c.type))) return;
  if(kind==='cycle'||kind==='radial'){
    if(kind==='radial'&&(columns.length!==2||![12,24].includes(count))) return;
    if(kind==='cycle'&&![12,365,366].includes(count)) return;
    if(count===12&&!rows.every(([m],i)=>monthIndex(m)===i||+m===i+1)) return;
    if(count===24&&!rows.every(([h],i)=>Number(String(h).split(':')[0])===i)) return;
    const series=columns.slice(1).map((c,j)=>({name:c.name,column:j+1,values:rows.map(r=>r[j+1])}));
    if(!series.some(s=>s.values.some(Number.isFinite))) return;
    return {kind,series,measure,years:[null],unit:measure.unit||'',count};
  }
  if(columns.length!==2||rows.some(r=>!r[0]||!Number.isFinite(r[1])||r[1]<0)) return;
  const total=rows.reduce((n,r)=>n+r[1],0);
  if(kind==='seats'){
    if(!/^seats?$/i.test(measure.name)||!total||total>5000||rows.some(r=>!Number.isInteger(r[1]))) return;
  }else if(count<2||count>6||Math.abs(total-100)>1e-8) return;
  const series=rows.map(([name,v],row)=>({name:String(name),values:[v],row}));
  return {kind,series,measure,years:[null],total,unit:kind==='seats'?'':'%'};
}
