// Reserve advance widths in ems, rounded up for Arial, Helvetica and Liberation Sans.
export function measure(value, size=12) {
  let em=0;
  for(const c of String(value)){
    if(".,:; !ilI'|".includes(c)) em+=.34;
    else if("ftrj".includes(c)) em+=.42;
    else if("MWmw%@".includes(c) || c.codePointAt(0)>255) em+=1.05;
    else if(/[A-Z]/.test(c)) em+=.81;
    else em+=.64;
  }
  return Math.ceil(em*size);
}

export function wrap(value, room, size=12){
  const lines=[];
  let line='';
  for(const word of String(value||'').trim().split(/\s+/)){
    if(line && measure(line+' '+word,size)>room){
      lines.push(line);
      line='';
    }
    if(line) line+=' ';
    for(const c of word){
      if(measure(line+c,size)>room){
        lines.push(line);
        line='';
      }
      line+=c;
    }
  }
  if(line) lines.push(line);
  return lines;
}

export const palette = dark => dark ?
 ['#68caff','#ffae70','#557df5','#199b19','#af739b','#f5f5c3','#e1a5b9','#419be1','#9bc323']:
 ['#005999','#a34105','#191937','#675cf4','#557b5f','#194b4b','#c323b9','#2d2373','#731919'];
export const round = x=>Math.round(x*1000)/1000;

export function domain(values,fit=false){
  let low=fit?Infinity:0,high=fit?-Infinity:0;
  for(const v of values) if(Number.isFinite(v)){
    low=Math.min(low,v);
    high=Math.max(high,v);
  }
  if(!Number.isFinite(low)) low=high=0;
  if(fit){
    const air=((high-low)||Math.abs(low)||1)*.06;
    low=low>=0?Math.max(0,low-air):low-air;
    high=high<=0?Math.min(0,high+air):high+air;
  }
  const span=(high-low)||1;
  const base=10**Math.floor(Math.log10(span/4));
  const whole=values.every(v=>!Number.isFinite(v)||Number.isInteger(v));
  const steps=[1,2,2.5,5,10].map(n=>n*base);
  const step=steps.find(n=>n>=span/5&&(!whole||Number.isInteger(n)))||1;
  const min=Math.floor(low/step)*step;
  const max=Math.ceil((low===high?1:high)/step)*step;
  const ticks=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>+(min+i*step).toPrecision(14));
  return {min,max,ticks};
}
const sources=['Wind','Solar','Hydro','Bioenergy','Other renewables','Nuclear','Gas','Coal','Other fossil'];

// Reserve the same slots when a source is absent or columns change places.
export function seriesColors(columns,dark,theme){
  const colors=palette(dark);
  if(theme?.accent){
    const slot=palette(false).indexOf(theme.accent);
    if(slot>=0) [colors[0],colors[slot]]=[colors[slot],colors[0]];
    else if(!dark) colors[0]=theme.accent;
  }
  const names=columns.slice(1).map(c=>c.name);
  const slots=new Map();
  const free=new Set(colors.keys());
  for(const name of names){
    const index=sources.indexOf(name);
    if(index<0) continue;
    slots.set(name,index);
    free.delete(index);
  }
  for(const name of [...names].sort()){
    if(slots.has(name)) continue;
    const slot=free.values().next().value??slots.size%colors.length;
    slots.set(name,slot);
    free.delete(slot);
  }
  return names.map(name=>colors[slots.get(name)]);
}
