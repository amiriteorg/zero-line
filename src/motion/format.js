import {rounded} from '../display.js';
import {language} from '../language.js';
import {formatter,precision} from '../numbers.js';
import {wrap,width} from './scene.js';

export const interpolation='Values between observations are interpolated during playback. Pausing selects the nearest observation.';

export function formatting(project,data){
  const local=formatter(project);
  const english=language(project)==='en';
  const digits=project.options.decimals??data.digits??data.measure?.digits??0;
  function format(v,unit=data.unit,precision=digits,exact=false,style=data.format){
    if(!Number.isFinite(v)) return '—';
    if(!exact) v=rounded(v,style);
    const places=exact?precision:style?.digits??project.options.decimals??precision;
    const tiny=!!v&&!Number(v.toFixed(places));
    let s=local.number(v,places);
    if(tiny) s=(v>0?'<':'>-')+local.number(10**-places,places);
    if(/^[$£€¥₹]$/.test(unit)) return unit+s;
    const gap=unit==='%'&&english?'':' ';
    return unit?s+gap+unit:s;
  }
  const words=s=>String(s||'').replace(/(\d+(?:[.,]\d+)?)\s*%/g,(_,n)=>format(Number(n.replace(',','.')),'%'));
  const tick=(v,unit=data.unit)=>format(v,unit,precision(v),true);
  return {format,words,tick};
}

// Reserve space for both extremes during playback, even when each
// series has its own precision and suffix.
export function amountWidth(f,size){
  const {min,max}=f.plan.scale;
  return Math.max(...f.data.series.map(s=>{
    const length=v=>width(f.format(v,s.unit,s.digits,false,s.format),size,true);
    return Math.max(length(min),length(max));
  }));
}

// Find the narrowest measure that retains the original line count.
// A long word must fit intact unless it already exceeds the whole line.
export function headline(title,max,size){
  let best=wrap(title,max,size);
  if(best.length<2) return best;
  let lo=Math.min(max,Math.max(...title.split(/\s+/).map(s=>width(s,size))));
  let hi=max;
  while(hi-lo>1){
    const mid=Math.floor((hi+lo)/2);
    const attempt=wrap(title,mid,size);
    if(attempt.length>best.length) lo=mid;
    else{
      best=attempt;
      hi=mid;
    }
  }
  return best;
}
