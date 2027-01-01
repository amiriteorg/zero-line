// Settings change the presentation. Keep original observations and column
// indices so edits, exports and a return to the input order are reversible.
export function summary(values){
  const sorted=values.filter(Number.isFinite).sort((a,b)=>a-b);
  const n=sorted.length;
  if(!n) return;
  const median=(sorted[Math.floor(n/2)]+sorted[Math.floor((n-1)/2)])/2;
  const mean=sorted.reduce((a,b)=>a+b,0)/n;
  return {n,min:sorted[0],median,mean,max:sorted.at(-1),missing:values.length-n};
}

export function rounded(value,style){
  if(!Number.isFinite(value)||!style?.round) return value;
  return Math.sign(value)*Math.round(Math.abs(value)/style.round)*style.round;
}

export function intervalFor(row,o){
  const low=row?.[o.whiskerLow],high=row?.[o.whiskerHigh];
  if(o.whiskerLow===o.whiskerHigh||!Number.isFinite(low)||!Number.isFinite(high)||low>high) return;
  return [low,high];
}

export function display(data,{options:o,table}){
  if(!data) return;
  const {kind,years}=data;
  if(['lines','area','small','rank'].includes(kind)&&o.hiddenSeries?.length){
    data.series=data.series.filter(s=>!o.hiddenSeries.includes(s.name));
    if(!data.series.length) return;
  }
  if(['bars','vertical'].includes(kind)){
    if(years.length===1){
      // A confidence interval for a sum cannot be inferred by summing
      // lower and upper bounds. Leave the remainder without whiskers.
      for(const s of data.series) s.interval=intervalFor(table.rows[s.row],o);
      const small=s=>Number.isFinite(s.values[0])&&Math.abs(s.values[0])<o.groupBelow;
      const parts=data.series.filter(small);
      if(parts.length){
        const name=o.remainder?.trim()||'Other';
        const kept=data.series.filter(s=>!small(s));
        const values=[parts.reduce((sum,s)=>sum+s.values[0],0)];
        data.series=[...kept,{name,values}];
      }
    }
    const last=s=>s.values.at(-1);
    if(o.barOrder==='input') data.series.sort((a,b)=>(a.row??Infinity)-(b.row??Infinity));
    if(['ascending','descending'].includes(o.barOrder)){
      const sign=o.barOrder==='ascending'?1:-1;
      data.series.sort((a,b)=>Number(last(a)==null)-Number(last(b)==null)||sign*(last(a)-last(b)));
    }
    if(o.barOrder&&o.barOrder!=='auto') data.chronological=true;
    if(kind==='bars'&&o.barGuide==='target'&&Number.isFinite(o.target)) data.benchmark=o.target;
    if(kind==='bars'&&o.barGuide==='mean'){
      data.averages=years.map((_,j)=>summary(data.series.map(s=>s.values[j]))?.mean??null);
    }
  }
  if(o.formats){
    const base=o.formats[data.measure.i??table.columns.indexOf(data.measure)];
    data.format=base;
    if(base?.unit) data.unit=base.unit;
    if(base?.digits!=null) data.digits=base.digits;
    for(const s of data.series){
      const style=o.formats[s.column]??(s.column==null?base:null);
      if(!style) continue;
      s.format=style;
      if(style.unit) s.unit=style.unit;
      if(style.digits!=null) s.digits=style.digits;
    }
  }
  return data;
}

export function whisker(f,index,p,q,horizontal,half){
  const point=(v,offset)=>horizontal?[v,p+offset]:[p+offset,v];
  const [a,b]=q;
  f.shape([point(a,0),point(b,0)],f.c.page,4);
  f.shape([point(a,0),point(b,0)],f.c.ink,1.5,1,null,{role:'whisker',record:[index]});
  for(const end of q) f.shape([point(end,-half),point(end,half)],f.c.ink,1.5);
}
