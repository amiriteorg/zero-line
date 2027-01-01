import {measures} from './numbers.js';
import {validate} from './data.js';

// Keep an annotation attached to its observation, or drop it with its target.
function moveRows(o,position){
  if(o.addChanges) o.addChanges=o.addChanges.map(position).filter(i=>i>=0);
  if(o.notes) o.notes=o.notes.map(n=>({...n,anchor:position(n.anchor)})).filter(n=>n.anchor>=0);
  const anchor=position(o.anchor??0);
  if(anchor<0){
    delete o.anchor;
    delete o.note;
  }else if(o.note||o.anchor!==undefined) o.anchor=anchor;
  if(o.band?.some(i=>position(i)<0)){
    delete o.band;
    delete o.shade;
  }else if(o.band) o.band=o.band.map(position);
  for(const key of ['from','to']){
    if(o[key]===undefined) continue;
    const at=position(o[key]);
    if(at<0) delete o[key];
    else o[key]=at;
  }
}

function removeColumn(table,o,index){
  table.columns.splice(index,1);
  for(const row of table.rawRows) row.splice(index,1);
  const position=i=>i>index?i-1:i;
  if(o.notes) o.notes=o.notes.filter(n=>n.noteSeries!==index).map(n=>({...n,noteSeries:position(n.noteSeries)}));
  if((o.noteSeries??1)===index) delete o.note;
  for(const key of ['focus','stackFocus','metric','noteSeries','lower','upper','sortBy','formatField','whiskerLow','whiskerHigh','heat','sparkFrom','sparkTo']){
    if(o[key]===index) delete o[key];
    else if(o[key]!==undefined) o[key]=position(o[key]);
  }
  for(const field of ['colors','formats','headers']){
    if(!o[field]) continue;
    const next={};
    for(const [key,value] of Object.entries(o[field])){
      if(+key!==index&&position(+key)>0) next[position(+key)]=value;
    }
    o[field]=next;
  }
  if(index===0) delete o.matches;
}

export function remove(project,what,index){
  const {table,options:o}=project;
  if(what==='row'){
    if(table.rawRows.length<=1) return;
    if(o.matches) delete o.matches[table.rows[index][0]];
    table.rawRows.splice(index,1);
    table.rowNumbers.splice(index,1);
    moveRows(o,i=>i===index?-1:i>index?i-1:i);
  }else{
    if(table.columns.length<=2) return;
    const wasMixed=measures(project).mixed;
    for(let i=table.columns.length-1;i>index;i--){
      const formula=table.columns[i].formula;
      if(!formula) continue;
      if(formula.a===index||formula.b===index) removeColumn(table,o,i);
      else{
        if(formula.a>index) formula.a--;
        if(formula.b>index) formula.b--;
      }
    }
    removeColumn(table,o,index);
    if(wasMixed&&!measures(project).mixed){
      o.percent=table.columns.slice(1).some(c=>c.type==='percent');
      delete o.measureType;
    }
  }
  project.table=validate(table);
  project.corrections.push({operation:'remove-'+what,index});
}

export function restoreExcluded(project){
  const t=project.table;
  const before=[...t.rowNumbers];
  const rows=t.rawRows.map((cells,i)=>({line:before[i],cells}));
  rows.push(...t.excluded);
  rows.sort((a,b)=>a.line-b.line);
  t.rowNumbers=rows.map(r=>r.line);
  t.rawRows=rows.map(r=>t.columns.map((_,c)=>r.cells[c]??''));
  t.restored=true;
  moveRows(project.options,i=>t.rowNumbers.indexOf(before[i]));
  project.table=validate(t);
}
