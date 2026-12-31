import {labels} from './language.js';
import {monthIndex} from './cells.js';
import {measure} from './layout.js';

// The writer, hover inspection and dragging all use the same time coordinates.
export function horizontal(table,code=table.language){
  const {months}=labels(code);
  const first=table.columns[0];
  const values=table.rows.map(row=>row[0]);
  const dates=first.type==='date';
  const years=values.every(v=>Number.isInteger(v)&&v>=1000&&v<=9999);
  const named=first.period==='monthName';
  const time=dates||years||named;
  const raw=values.map((v,i)=>dates?Date.parse(v):named?monthIndex(v):years?v:i);
  const valid=raw.filter(Number.isFinite);
  const lo=Math.min(...valid),hi=Math.max(...valid);
  const at=i=>hi>lo&&Number.isFinite(raw[i])?(raw[i]-lo)/(hi-lo):i/Math.max(1,raw.length-1);
  const annual=values.every(v=>v?.toString().endsWith('-01-01'));
  const monthly=values.every(v=>v?.toString().endsWith('-01'));
  function label(i){
    const value=values[i];
    if(!value||!dates) return named?months[monthIndex(value)]:String(value??'');
    const [iso,clock]=value.split('T');
    const [year,month,day]=iso.split('-').map(Number);
    if(clock){
      const sameDay=values.every(v=>v?.startsWith(iso));
      return (sameDay?'':day+' '+months[month-1]+' ')+clock.slice(0,clock.endsWith(':00Z')?5:8);
    }
    if(first.period==='week'){
      const thursday=new Date(Date.parse(value)+3*86400000);
      const y=thursday.getUTCFullYear();
      return 'W'+Math.ceil((+thursday-Date.UTC(y,0,1)+86400000)/604800000)+' '+y;
    }
    if(first.period==='quarter') return 'Q'+Math.ceil(month/3)+' '+year;
    if(annual&&first.period!=='month') return String(year);
    return (monthly?'':day+' ')+months[month-1]+' '+year;
  }
  function nearest(fraction){
    let best=0;
    for(let i=1;i<raw.length;i++){
      if(Math.abs(at(i)-fraction)<Math.abs(at(best)-fraction)) best=i;
    }
    return best;
  }
  return {time,years,dates,at,label,nearest};
}

// Keep both ends. Skip interior ticks that would collide with either end.
export function calendarTicks(axis,rows,x,left,right){
  const sorted=rows.map((_,i)=>i).sort((a,b)=>axis.at(a)-axis.at(b));
  const last=sorted.at(-1);
  const finalX=x(last);
  const end=finalX-measure(axis.label(last))/2;
  let previous=-Infinity;
  const ticks=[];
  for(const i of sorted){
    const value=axis.label(i);
    const half=measure(value)/2;
    const center=Math.max(left+half,Math.min(x(i),right-half));
    if(i!==last&&(center-half<previous+6||center+half>end-8)&&ticks.length) continue;
    const y=i===last&&center-half<previous+6?18:0;
    ticks.push({center,value,y});
    previous=center+half;
  }
  return ticks;
}
// A divisor of the span includes both endpoints without a short final gap.
export function yearStep(last,spacing){
  let step=Math.max(1,Math.ceil(36/Math.max(.01,spacing)));
  while(step<last&&last%step) step++;
  return Math.min(step,last)||1;
}
