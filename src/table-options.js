import {numericField} from './suggest.js';

export function tableOptions({table,options:o}){
  const {columns}=table;
  const first=columns.findIndex((c,i)=>i>0&&/^\d{4}$/.test(c.name));
  const names=columns.slice(first).map(c=>c.name);
  const history=first===4&&columns[1].name==='Code'&&columns[2].name.includes('%')&&
    names.length>1&&names.every((name,i)=>/^\d{4}$/.test(name)&&+name===+names[0]+i);
  const indexes=columns.map((_,i)=>i);
  const fields=indexes.filter(i=>!history||i<first&&columns[i].name!=='Code');
  const heat=o.heat??(history?3:0);
  const sparkFrom=o.sparkFrom??(history?first:0);
  const sparkTo=o.sparkTo??(history?columns.length-1:0);
  const numeric=indexes.filter(i=>i&&numericField(columns[i]));
  const trend=sparkFrom&&sparkTo?numeric.filter(i=>i>=sparkFrom&&i<=sparkTo):[];
  if(heat&&!fields.includes(heat)) fields.push(heat);
  return {fields,heat,history,numeric,trend,sparkFrom,sparkTo};
}

export function extent(rows,fields){
  let low=Infinity,high=-Infinity;
  for(const row of rows) for(const i of fields){
    if(Number.isFinite(row[i])){
      low=Math.min(low,row[i]);
      high=Math.max(high,row[i]);
    }
  }
  return [low,high];
}
