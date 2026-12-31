import {validate} from './data.js';

const string=v=>typeof v==='string';
function shape(table){
  const {rawRows,columns,rowNumbers,excluded}=table;
  if(!['da','en'].includes(table.locale)) return false;
  if(!Array.isArray(table.rows)||table.rows.length!==rawRows?.length) return false;
  return Array.isArray(columns)&&columns.length>=2&&
    columns.every(c=>string(c.name)&&['number','percent','text','date'].includes(c.type))&&
    Array.isArray(rawRows)&&rawRows.length&&
    rawRows.every(row=>Array.isArray(row)&&row.length===columns.length&&row.every(string))&&
    Array.isArray(rowNumbers)&&rowNumbers.length===rawRows.length&&rowNumbers.every(Number.isSafeInteger)&&
    Array.isArray(excluded)&&excluded.every(item=>['title','note'].includes(item.kind));
}

// Check metadata before replacing the current work. Recompute derived values
// from the editable cells, including any corrections made before the save.
export function readProject(raw){
  const p=JSON.parse(raw);
  if(p?.format!=='zero-line'||p.version!==1||!p.table||!shape(p.table)||
      !Array.isArray(p.corrections)||![p.original,p.title,p.subtitle,p.source].every(string)){
    throw Error('Choose a valid Zero Line project file.');
  }
  p.options={kind:'lines',...p.options};
  const o=p.options;
  const options=['lines','area','small','bars','stacked','columns','clusters','vertical','grouped','dots','arrows','scatter','table','map'];
  if(o.numbers!==undefined&&!['en','da','space'].includes(o.numbers)||
     !options.includes(o.kind)||o.region&&!['europe','world','custom'].includes(o.region)||
     o.region==='custom'&&!Array.isArray(o.geo)||
     o.colors&&Object.values(o.colors).some(c=>!string(c)||!/^#[\da-f]{6}$/i.test(c))||
     o.band&&(!Array.isArray(o.band)||o.band.length!==2||!o.band.every(Number.isSafeInteger))){
    throw Error('Check the chart settings in this project.');
  }
  const checked=validate(p.table);
  if(JSON.stringify(checked.rows)!==JSON.stringify(p.table.rows)) throw Error('Inconsistent table values in this project.');
  p.table=checked;
  return p;
}
