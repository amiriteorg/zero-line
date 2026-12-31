// The same decimal precision travels with each column into the reader file.
export function precision(n){
  if(!Number.isFinite(n)) return 0;
  const [whole,exponent]=String(n).split('e');
  return Math.max(0,(whole.split('.')[1]?.length||0)-Number(exponent||0));
}

export function convention(project){
  return project.options.numbers||project.table.numbers||project.table.locale||'en';
}

export function formatter(project){
  const style=convention(project);
  const mark=style==='en'?'.':',';
  const group=style==='space'?' ':style==='da'?'.':',';
  function number(n,digits=precision(n)){
    if(!Number.isFinite(n)) return '—';
    if(digits>20) return n.toExponential().replace('.',mark);
    const [integer,fraction]=n.toFixed(digits).split('.');
    return integer.replace(/\B(?=(\d{3})+(?!\d))/g,group)+(fraction?mark+fraction:'');
  }
  function value(n,index,suffix){
    if(!Number.isFinite(n)) return '—';
    const column=project.table.columns[index];
    const unit=suffix??(project.options.percent?' %':'');
    const amount=number(n,column?.digits);
    if(column?.currency){
      const code=column.currency;
      return code.length===1?code+amount:amount+' '+code;
    }
    return amount+unit;
  }
  return {number,value};
}
