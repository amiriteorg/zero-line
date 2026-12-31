import {categoryAxis} from './motion/data.js';
import {horizontal} from './time.js';

export const numericField=c=>c.type==='number'||c.type==='percent';

export function across(table){
  return table.columns.length>2&&
    table.columns.slice(1).every(c=>/^\d{4}$/.test(c.name)&&numericField(c));
}

function unit(c){
  if(c.unit) return c.unit;
  if(c.currency) return c.currency;
  if(c.type==='percent'||c.name.includes('%')) return '%';
  return c.name.match(/\(([^)]+)\)$|,\s*([^,]+)$/)?.slice(1).find(Boolean)?.toLowerCase()||'';
}

export function suggestion(table){
  if(categoryAxis(table.columns[0])&&across(table)) return ['lines','One line per year, in row order.'];
  if(horizontal(table).time) return ['lines','Lines show change across years or dates.'];
  if(across(table)) return ['arrows','Arrows compare the first and last year. Swap to see all years as lines.'];
  const fields=table.columns.slice(1).filter(numericField);
  if(fields.length===2){
    const peaks=fields.map(c=>{
      const i=table.columns.indexOf(c);
      return table.rows.reduce((max,r)=>Math.max(max,Math.abs(r[i]||0)),0);
    });
    if(unit(fields[0])!==unit(fields[1])||Math.max(...peaks)>20*Math.min(...peaks)){
      return ['scatter','A scatter plot shows both measurements despite their different units or sizes.'];
    }
    return ['grouped','Paired bars compare two numbers for each name.'];
  }
  return ['bars','Bars compare values by name.'];
}
