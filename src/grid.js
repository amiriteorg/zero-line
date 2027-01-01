import {circularData} from './motion/parts.js';
import {missingTowns,specialData} from './motion/special.js';
import {distributionReview} from './desk-options.js';
import {calculationForm} from './calculations.js';
import {remove} from './removal.js';
import {measure} from './layout.js';
import {rowFormats} from './numbers.js';
import {escapeHTML as esc,correctCell,parseTable,validate} from './data.js';

export function reviewPaste(input){
  const review=document.createElement('details');
  review.id='pending-'+input.id;
  review.hidden=true;
  const heading=document.createElement('summary');
  heading.textContent='Check before drawing';
  const fields=document.createElement('div');
  review.append(heading,fields);
  input.nextElementSibling.after(review);
  // Don't reparse a large spreadsheet on each keystroke. A change to
  // the input invalidates the last review until the writer opens it again.
  input.addEventListener('input',()=>{
    review.open=false;
    review.hidden=!input.value.length;
    fields.replaceChildren();
  });
  review.ontoggle=()=>{
    if(!review.open) return;
    let table;
    try{
      table=parseTable(input.value);
    }catch(error){
      fields.textContent=error.message;
      return;
    }
    distributionReview(table,fields);
    if(!fields.children.length) fields.textContent='No numeric columns to summarize.';
  };
}

function gridCell(table,r,c,series){
  const column=table.columns[c];
  const invalid=table.errors.some(e=>e.row===r && e.column===c);
  const number=['percent','number'].includes(column.type);
  const label=column.name+', row '+table.rowNumbers[r];
  let value=table.rawRows[r][c];
  if(number && !invalid && value!=='' && c>0){
    const digits=series?.digits??column.digits;
    value=table.rows[r][c].toFixed(digits);
    if((column.reading||table.locale)==='da') value=value.replace('.',',');
    const symbol=table.rowMeasures?.[r]??column.unit??(column.type==='percent'?'%':column.currency);
    if(symbol) value+=' '+symbol;
  }
  const width=Math.max(95,measure(value,14)+22);
  return `<td><input ${column.formula?'readonly':''} style="width:${width}px" class="${number?'numeric':''}" data-cell="${r}:${c}" aria-label="${esc(label)}" aria-invalid="${invalid}" value="${esc(value)}"></td>`;
}

export function grid(project,remember,render){
  const t=project.table;
  const fields=document.querySelector('#summary-fields');
  distributionReview(t,fields);
  fields.parentNode.hidden=!fields.children.length;
  if(!document.querySelector('#paste-data').value) document.querySelector('#pending-paste-data').hidden=true;
  calculationForm(project,remember,()=>{
    project.table=validate(t);
    render();
  });
  document.querySelector('#row-count').textContent=t.rows.length+' rows · '+t.columns.length+' columns';
  function removal(what,labels,required){
    const select=document.querySelector('#'+what+'-to-remove');
    const button=document.querySelector('#remove-'+what);
    select.replaceChildren();
    for(const label of labels) select.add(new Option(label));
    button.disabled=select.disabled=labels.length<=required;
    button.onclick=()=>{
      remember();
      remove(project,what,select.selectedIndex);
      render();
    };
  }
  removal('row',t.rawRows.map((r,i)=>t.rowNumbers[i]+' · '+r[0]),1);
  removal('column',t.columns.map(c=>c.name),2);
  const formats=rowFormats(project);
  const headings=t.columns.map(c=>`<th scope="col">${esc(c.name)}<span class="type-tag">${esc(c.type)}</span></th>`);
  const body=t.rows.map((row,r)=>{
    const cells=row.map((_,c)=>gridCell(t,r,c,formats?.[r]));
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
  const report=document.querySelector('#import-report');
  const parts=circularData(t,'ring');
  if(parts?.rounded) report.append('Rounded shares total '+Number(parts.total.toFixed(7))+'%. Rounding can explain the difference from 100%. ');
  const summary=[];
  const repeated=new Map();
  for(const {currency,type} of t.columns){
    if(!currency) repeated.set(type,(repeated.get(type)||0)+1);
  }
  for(const column of t.columns){
    const {name,type,currency}=column;
    if(!currency&&repeated.get(type)>3) continue;
    summary.push(name+' as '+type+(currency?' ('+currency+')':''));
  }
  for(const [type,count] of repeated){
    if(count<=3) continue;
    const noun={text:'text',number:'numbers',percent:'percentages',date:'dates'}[type];
    summary.push(count+' columns of '+noun);
  }
  t.columns.forEach((column,i)=>{
    if(column.unit) report.append(column.name+' converted to '+column.unit+'. ');
    if(column.askOrder){
      const day=column.order==='day';
      const swap=document.createElement('button');
      swap.id=i===0?'swap-date':'swap-date-'+i;
      swap.textContent=day?'Use month first':'Use day first';
      swap.onclick=()=>{
        remember();
        column.order=day?'month':'day';
        project.table=validate(t);
        render();
      };
      report.append(column.name+' uses '+column.order+' first. ',swap);
    }
    if(!column.ambiguous) return;
    const thousands=column.reading==='da';
    const change=document.createElement('button');
    change.textContent=thousands?'Read dots as decimals':'Read dots as thousands';
    change.onclick=()=>{
      remember();
      column.reading=thousands?'en':'da';
      t.numbers=column.reading;
      project.table=validate(t);
      render();
    };
    report.append(column.name+' uses dots for '+(thousands?'thousands. ':'decimals. '),change);
  });
  const missing=missingTowns(t);
  if(missing.length) report.append(' For a map, add latitude and longitude for '+missing.slice(0,6).join(', ')+(missing.length>6?' and '+(missing.length-6)+' more':'')+'. ');
  const o=project.options;
  if(o.kind==='waterfall'){
    const chart=specialData(t,o.kind,o);
    for(const {i,name,add} of chart?.checks??[]){
      report.append(name+' equals the running total. '+(add?'Added as a change. ':'Shown as a total. '));
      const change=document.createElement('button');
      change.textContent=(add?'Use as total':'Add as change')+' · '+name;
      change.onclick=()=>{
        remember();
        const choices=new Set(o.addChanges);
        if(add) choices.delete(i);
        else choices.add(i);
        o.addChanges=[...choices];
        render();
      };
      report.append(change);
    }
  }
  const swap=document.querySelector('#headings');
  swap.hidden=!!project.corrections.length||!!t.restored;
  swap.textContent=t.hasHeadings===false?'Use first row as headings':'Use first row as data';
  if(t.hasHeadings===false) report.append('No headings detected. Named the columns and kept the first row. ');
  report.append(' Read '+summary.join(', ')+'. ');
  document.querySelector('#restore-excluded').hidden=!t.excluded.length||t.restored;
}
