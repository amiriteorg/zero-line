import {clamp} from '../motion/data.js';

export function selectedTime(plan){
  const years=plan.data.years;
  const i=years.indexOf(plan.project.moment?.year);
  return i<0?years.length-1:i;
}

// Two unrelated tables can have identical years. Only continue a trace
// when both the observations and their interpretation are unchanged.
export function passage(previous,next){
  const {plan,time}=next;
  const old=previous?.plan;
  const same=old&&old.data.kind===plan.data.kind&&
    JSON.stringify(old.project.table)===JSON.stringify(plan.project.table)&&
    JSON.stringify(old.data.series)===JSON.stringify(plan.data.series)&&
    (old.project.moment?.mode||0)===(plan.project.moment?.mode||0);
  const trace=['lines','area','small'].includes(plan.data.kind);
  const from=same?previous.time:trace?0:time;
  const travel=!!same;
  return {from,to:time,fade:!!previous&&!travel,travel};
}

export function yearText(years,time,showEstimate){
  const year=years[Math.floor(time)];
  if(year==null) return '';
  if(Number.isInteger(time)) return String(year);
  return (showEstimate?'Interpolated · ':'')+year+'–'+years[Math.ceil(time)];
}

export function timeAt(path,progress){
  const time=path.from+(path.to-path.from)*clamp(progress);
  const nearest=Math.round(time);
  return Math.abs(time-nearest)<1e-8?nearest:time;
}
