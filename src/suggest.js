import {mapSuggestion} from './atlas/data.js';
import {year} from './motion/years.js';
import {circularData} from './motion/parts.js';
import {orderedLabels} from './motion/years.js';
import {recommend} from './motion/special.js';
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
  return across(table)&&!categoryAxis(table.columns[0],table.rows)&&!horizontal(table).time;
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
  const wide=yearColumns&&!down&&!categoryAxis(columns[0],rows);
  const time=down||yearColumns;
  const fields=columns.slice(1).filter(numericField);
  const symbols=wide?rowUnits(table):fields.map(unit);
  // A column without a unit is a separate measure beside a labelled
  // column. With years across the top, an unlabelled row is just a name.
  const keys=new Set(symbols.map(s=>unitKey(s)||s));
  if(wide) keys.delete('');
  const units=keys.size>1;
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
  if(circularData(table,'seats')) return ['seats','Each seat has its own dot, in group order.'];
  const map=mapSuggestion(table);
  if(map) return map;
  const {columns,rows}=table;
  const match=recommend(table);
  if(match) return match;
  const date=columns.findIndex(c=>/^(year|år|jahr|année|año)$/i.test(c.name));
  if(date>0&&policy.fields.length>=3&&rows.every(r=>year(r[date]))&&new Set(rows.map(r=>r[0])).size<rows.length){
    return ['scatter','Follow two measurements for each name through time.'];
  }
  const {time,wide,units,apart,fields}=policy;
  if(fields.length===1&&orderedLabels(table)) return ['vertical','Columns keep the order of the labels.'];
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
