import {escapeHTML as esc,correctCell} from './data.js';

function gridCell(table,r,c){
  const column=table.columns[c];
  const invalid=table.errors.some(e=>e.row===r && e.column===c);
  const number=['percent','number'].includes(column.type);
  const label=column.name+', row '+table.rowNumbers[r];
  let value=table.rawRows[r][c];
  if(number && !invalid && value!=='' && c>0){
    const digits=table.precision[c];
    value=table.rows[r][c].toFixed(digits);
    if(table.locale==='da') value=value.replace('.',',');
    if(column.type==='percent') value+=' %';
  }
  return `<td><input class="${number?'numeric':''}" data-cell="${r}:${c}" aria-label="${esc(label)}" aria-invalid="${invalid}" value="${esc(value)}"></td>`;
}

export function grid(project,remember,render){
  const t=project.table;
  document.querySelector('#row-count').textContent=t.rows.length+' rows · '+t.columns.length+' columns';
  const precision=t.columns.map((_,c)=>t.rawRows.reduce((max,row)=>{
    const decimal=t.locale==='da'?',':'.';
    const digits=row[c].split(decimal)[1]?.match(/^\d+/)?.[0].length||0;
    return Math.min(15,Math.max(max,digits));
  },0));
  const table={...t,precision};
  const headings=t.columns.map(c=>`<th scope="col">${esc(c.name)}<span class="type-tag">${esc(c.type)}</span></th>`);
  const body=t.rows.map((row,r)=>{
    const cells=row.map((_,c)=>gridCell(table,r,c));
    return `<tr><td>${esc(t.rowNumbers[r])}</td>${cells.join('')}</tr>`;
  });
  const el=document.querySelector('#data-grid');
  el.innerHTML=`<thead><tr><th scope="col">Row</th>${headings.join('')}</tr></thead><tbody>${body.join('')}</tbody>`;
  el.onchange=event=>{
    const [r,c]=event.target.dataset.cell.split(':').map(Number);
    remember();
    correctCell(project,r,c,event.target.value);
    render();
  };
  const kinds=[...new Set(t.excluded.map(e=>e.kind))];
  const omitted=t.excluded.length&&!t.restored?'Left out a '+kinds.join(' and a ')+'. ':'';
  const problems=t.errors.map(e=>'Check row '+e.line+', '+t.columns[e.column].name+' ('+e.value+'). Expected '+t.columns[e.column].type+'. This cell stays out of the chart.');
  document.querySelector('#import-report').textContent=omitted+problems.join(' ');
  document.querySelector('#restore-excluded').hidden=!t.excluded.length||t.restored;
}
