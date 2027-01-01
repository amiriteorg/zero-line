// Match a residual category, never an ordinary subject like “Other renewables”.
const rest=/^(?:others?|rest|remaining|remainder|andre|øvrige|resten|andet|andere|sonstige|autres|otros|otras)(?: parties| groups| candidates| countries| partier)?$/i;

export function remainder(s){
  return s.remainder||rest.test(s.name.trim());
}

export function lastGroup(a,b){
  return Number(remainder(a))-Number(remainder(b));
}

export function categoryOrder(series,order){
  if(order==='input') series.sort((a,b)=>(a.row??Infinity)-(b.row??Infinity));
  else if(order==='ascending'||order==='descending'){
    const sign=order==='ascending'?1:-1;
    const last=s=>s.values.at(-1);
    series.sort((a,b)=>Number(last(a)==null)-Number(last(b)==null)||sign*(last(a)-last(b)));
  }else series.sort(lastGroup);
}
