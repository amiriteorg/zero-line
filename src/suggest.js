import {categoryAxis} from './motion/data.js';
import {horizontal} from './time.js';

export const numericField=c=>c.type==='number'||c.type==='percent';

export function across(table){
  return table.columns.length>2&&
    table.columns.slice(1).every(c=>/^\d{4}$/.test(c.name)&&numericField(c));
}

function namedUnit(name){
  const suffix=name.match(/\(([^)]+)\)$|\[([^\]]+)\]$|,\s*([^,]+)$|(?:^|\s)(°[CF]|mm|cm|km|m|mg|kg|g|kr\.|USD|EUR|DKK|[$€£¥₹])$/);
  return suffix?.slice(1).find(Boolean)?.trim()||(name.includes('%')?'%':'');
}

export function unit(c){
  return c.unit||c.currency||(c.type==='percent'?'%':namedUnit(c.name));
}

export function panelName(name,symbol){
  return !symbol||namedUnit(name)===symbol?name:name+' ('+symbol+')';
}

export const scaleNote='Each on its own scale';

// Compare the largest magnitude in each series. With years across the top,
// each row is a series unless time or categories also run down the side.
export function scalePolicy(table){
  const {columns,rows}=table;
  const down=horizontal(table).time;
  const yearColumns=across(table);
  const wide=yearColumns&&!down&&!categoryAxis(columns[0]);
  const time=down||yearColumns;
  const fields=columns.slice(1).filter(numericField);
  const symbols=wide?rows.map(r=>namedUnit(String(r[0]))||unit(fields[0])):fields.map(unit);
  const units=new Set(symbols).size>1;
  const indices=fields.map(c=>columns.indexOf(c));
  const peaks=Array(wide?rows.length:fields.length).fill(0);
  for(const [i,row] of rows.entries()){
    for(const [j,column] of indices.entries()){
      const k=wide?i:j;
      peaks[k]=Math.max(peaks[k],Math.abs(row[column]||0));
    }
  }
  const nonzero=peaks.filter(v=>v>0);
  const apart=Math.max(...nonzero)>10*Math.min(...nonzero);
  return {time,wide,units,apart,symbols,fields};
}

export function suggestion(table,policy=scalePolicy(table)){
  const {time,wide,units,apart,fields}=policy;
  if(!time&&(units||apart)){
    const pair=fields.length===2&&table.rows.some(row=>fields.every(c=>Number.isFinite(row[table.columns.indexOf(c)])));
    return pair?['scatter','A scatter plot gives these measurements separate scales.']:
      ['table','A table keeps measurements with different units or sizes separate.'];
  }
  if(units) return ['small','These measurements have different units. Each has its own scale.'];
  if(wide) return ['arrows','Arrows compare the first and last year. Swap to see all years as lines.'];
  if(across(table)) return ['lines','One line per year, in row order.'];
  if(time) return ['lines','Lines show change across years or dates.'];
  if(fields.length===2) return ['grouped','Paired bars compare two numbers for each name.'];
  return ['bars','Bars compare values by name.'];
}
