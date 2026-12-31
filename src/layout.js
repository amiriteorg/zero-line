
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
 ['#68caff','#ffae70','#81d6ae','#d3acff','#ffd46d','#ff99bb','#a4bcff','#acda70','#dfb494']:
 ['#005999','#a34105','#007453','#7344a7','#795900','#aa2b59','#4257a3','#526c10','#794638'];
export const fmt = (n,unit='')=> Number.isFinite(n)?n.toFixed(1)+unit:'—';
export const round = x=>Math.round(x*1000)/1000;

export function domain(values){
  let low=0, high=0;
  for(const v of values) if(Number.isFinite(v)){
    low=Math.min(low,v);
    high=Math.max(high,v);
  }
  const span=(high-low)||1;
  const base=10**Math.floor(Math.log10(span/4));
  const step=[1,2,2.5,5,10].find(n=>n*base>=span/5)*base;
  const min=Math.floor(low/step)*step;
  const max=Math.ceil((low===high?1:high)/step)*step;
  const ticks=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>+(min+i*step).toPrecision(8));
  return {min,max,ticks};
}
