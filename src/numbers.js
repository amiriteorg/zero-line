import {rounded} from './display.js';
import {percentage,unit} from './unit-names.js';
import {rowUnits,yearsAcross} from './suggest.js';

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
  const numeric=fields.filter(c=>['number','percent'].includes(c.type));
  const mixed=numeric.some(percentage)&&numeric.some(c=>!percentage(c));
  const group=options.measureType||'number';
  const separate=options.kind==='small'||options.kind==='table';
  const available=numeric.filter(c=>!mixed||separate||percentage(c)===(group==='percent'));
  const bounds=[options.lower,options.upper];
  const interval=options.kind==='lines'&&bounds[0]!==bounds[1]&&available.length>=3&&bounds.every(i=>available.some(c=>c.i===i));
  const lines=available.filter(c=>!interval||!bounds.includes(c.i));
  const target=['bars','vertical'].includes(options.kind)?options.metric||fields.length:lines[0]?.i;
  const percent=mixed?!!target&&percentage(table.columns[target]):options.percent;
  return {mixed,lines,percent,interval,available};
}

// With years across the page, each observation belongs to a row series.
// Derive precision from the values so the offline reader needs no raw paste.
export function rowFormats({table,options}){
  if(!yearsAcross(table)) return;
  const symbols=rowUnits(table);
  const money=table.columns.some(c=>c.currency);
  return table.rows.map((row,i)=>{
    const places=row.slice(1).reduce((max,n)=>Math.max(max,precision(n)),0);
    const digits=money&&places?Math.max(2,places):places;
    const unit=symbols[i]||(options.percent?'%':'');
    return {unit,digits};
  });
}

export function formatter(project){
  const {mixed}=measures(project);
  const formats=rowFormats(project);
  const byRow=formats&&new Map(project.table.rows.map((r,i)=>[r,formats[i]]));
  const style=convention(project);
  const mark=style==='en'?'.':',';
  const group=style==='space'?' ':style==='da'?'.':',';
  function number(n,digits=precision(n)){
    if(!Number.isFinite(n)) return '—';
    if(digits>7||Math.abs(n)>=1e11) return n.toExponential().replace('.',mark);
    const [integer,fraction]=n.toFixed(digits).split('.');
    return integer.replace(/\B(?=(\d{3})+(?!\d))/g,group)+(fraction?mark+fraction:'');
  }
  function amount(n,digits,symbol){
    if(!Number.isFinite(n)) return '—';
    const text=number(n,digits);
    if(/^[$£€¥₹]$/.test(symbol)) return symbol+text;
    return symbol?text+' '+symbol:text;
  }
  function value(n,index,suffix,digits=project.table.columns[index]?.digits){
    const column=project.table.columns[index];
    const percent=!mixed&&project.options.percent;
    const fallback=percent?'%':'';
    const inferred=column&&unit(column)||fallback;
    const symbol=column?.currency||column?.unit||(suffix?.trim()??inferred);
    const style=project.options.formats?.[index];
    return amount(rounded(n,style),style?.digits??digits,style?.unit||symbol);
  }
  function cell(row,index,suffix){
    const series=byRow?.get(row);
    if(!series||!index||project.options.formats?.[index]) return value(row[index],index,suffix);
    return amount(row[index],series.digits,series.unit);
  }
  const tick=(n,i,suffix)=>value(n,i,suffix,precision(n));
  return {number,value,tick,cell};
}
