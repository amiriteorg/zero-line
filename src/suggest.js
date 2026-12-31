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

// A scatter plot gives unlike measurements their own axes. Treat year
// headings as observations of one measure, even in a table with metadata.
function separateScales(table){
  const fields=table.columns.slice(1).filter(numericField);
  if(fields.length<2) return false;
  const years=fields.filter(c=>/^\d{4}$/.test(c.name));
  const measures=years.length>=2?years:fields;
  if(new Set(measures.map(unit)).size>1) return true;
  const peaks=measures.map(c=>{
    const i=table.columns.indexOf(c);
    return table.rows.reduce((max,r)=>Math.max(max,Math.abs(r[i]||0)),0);
  }).filter(v=>v>0);
  return Math.max(...peaks)>10*Math.min(...peaks);
}

export function suggestion(table){
  const fields=table.columns.slice(1).filter(numericField);
  if(separateScales(table)){
    const pair=fields.length===2&&table.rows.some(row=>fields.every(c=>Number.isFinite(row[table.columns.indexOf(c)])));
    return pair?['scatter','A scatter plot gives these measurements separate scales.']:
      ['table','A table keeps measurements with different units or sizes separate.'];
  }
  if(categoryAxis(table.columns[0])&&across(table)) return ['lines','One line per year, in row order.'];
  if(horizontal(table).time) return ['lines','Lines show change across years or dates.'];
  if(across(table)) return ['arrows','Arrows compare the first and last year. Swap to see all years as lines.'];
  if(fields.length===2){
    return ['grouped','Paired bars compare two numbers for each name.'];
  }
  return ['bars','Bars compare values by name.'];
}
