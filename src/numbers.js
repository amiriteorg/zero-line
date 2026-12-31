// The same decimal precision travels with each column into the reader file.
export function precision(n){
  if(!Number.isFinite(n)) return 0;
  const [whole,exponent]=String(n).split('e');
  return Math.max(0,(whole.split('.')[1]?.length||0)-Number(exponent||0));
}

export function convention(project){
  return project.options.numbers||project.table.numbers||project.table.locale||'en';
}

// Percentages and counts cannot share a scale. Keep original column indices
// so colours, corrections and annotations still refer to the same fields.
export function measures({table,options}){
  const fields=table.columns.slice(1).map((c,j)=>({...c,i:j+1}));
  const mixed=fields.some(c=>c.type==='percent')&&fields.some(c=>c.type==='number');
  const group=options.measureType||'number';
  const separate=options.kind==='small'||options.kind==='table';
  const available=fields.filter(c=>['number','percent'].includes(c.type)&&(!mixed||separate||c.type===group));
  const bounds=[options.lower,options.upper];
  const interval=options.kind==='lines'&&bounds[0]!==bounds[1]&&available.length>=3&&bounds.every(i=>available.some(c=>c.i===i));
  const lines=available.filter(c=>!interval||!bounds.includes(c.i));
  const target=['bars','vertical'].includes(options.kind)?options.metric||fields.length:lines[0]?.i;
  const percent=mixed?table.columns[target]?.type==='percent':options.percent;
  return {mixed,lines,percent,interval,available};
}

export function formatter(project){
  const {mixed}=measures(project);
  const style=convention(project);
  const mark=style==='en'?'.':',';
  const group=style==='space'?' ':style==='da'?'.':',';
  function number(n,digits=precision(n)){
    if(!Number.isFinite(n)) return '—';
    if(digits>7||Math.abs(n)>=1e11) return n.toExponential().replace('.',mark);
    const [integer,fraction]=n.toFixed(digits).split('.');
    return integer.replace(/\B(?=(\d{3})+(?!\d))/g,group)+(fraction?mark+fraction:'');
  }
  function value(n,index,suffix,digits=project.table.columns[index]?.digits){
    if(!Number.isFinite(n)) return '—';
    const column=project.table.columns[index];
    const percent=mixed?column?.type==='percent':project.options.percent;
    const unit=suffix??(percent?' %':'');
    const amount=number(n,digits);
    if(column?.currency){
      const code=column.currency;
      return code.length===1?code+amount:amount+' '+code;
    }
    return amount+(column?.unit?' '+column.unit:unit);
  }
  const tick=(n,i,suffix)=>value(n,i,suffix,precision(n));
  return {number,value,tick};
}
