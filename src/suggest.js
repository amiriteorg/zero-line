import {categoryAxis} from './motion/data.js';
import {horizontal} from './time.js';
import {cellUnit,namedUnit,unit,unitKey} from './unit-names.js';
export {unit};

export const numericField=c=>c.type==='number'||c.type==='percent';

export function across(table){
  return table.columns.length>2&&
    table.columns.slice(1).every(c=>/^\d{4}$/.test(c.name)&&numericField(c));
}

export function yearsAcross(table){
  return across(table)&&!categoryAxis(table.columns[0])&&!horizontal(table).time;
}

export function rowUnits(table){
  const explicit=table.columns.slice(1).map(cellUnit).find(Boolean);
  return table.rows.map((row,i)=>(table.rowMeasures?.[i]??explicit)||namedUnit(String(row[0])));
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
  const symbols=wide?rowUnits(table):fields.map(unit);
  // Unlabelled rows provide no evidence of a different unit. Down a
  // column, however, a share and a plain numeric count cannot share an axis.
  const keys=new Set(symbols.map(s=>unitKey(s)||s));
  const countsAndShares=!wide&&keys.has('%')&&keys.has('');
  keys.delete('');
  const units=keys.size>1||countsAndShares;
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
