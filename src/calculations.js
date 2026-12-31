import {numericField} from './suggest.js';

export function calculate({a,b,op},row){
  const first=row[a],second=row[b];
  if(!Number.isFinite(first)||!Number.isFinite(second)) return null;
  if(op==='change') return +((first-second).toPrecision(14));
  if(!second) return null;
  const share=first/second*100;
  return Number.isFinite(share)?+share.toFixed(2):null;
}

export function calculationForm(project,remember,render){
  const {table}=project;
  const find=id=>document.getElementById(id);
  const a=find('operand-a'),b=find('operand-b');
  const list=table.columns.map((c,i)=>[c,i]).filter(([c,i])=>i&&numericField(c)&&!c.formula);
  find('calculation').hidden=list.length<2;
  for(const select of [a,b]){
    select.replaceChildren();
    for(const [c,i] of list) select.add(new Option(c.name,i));
  }
  b.selectedIndex=1;
  const name=find('calculation-name');
  name.oninput=()=>name.setCustomValidity('');
  find('add-column').onclick=()=>{
    if(!name.value.trim()||table.columns.some(c=>c.name===name.value.trim())){
      name.setCustomValidity('Give this column a new name.');
      name.reportValidity();
      return;
    }
    const op=find('operation').value;
    const formula={op,a:+a.value,b:+b.value};
    const col={name:name.value.trim(),type:op==='share'?'percent':'number',formula};
    remember();
    table.columns.push(col);
    for(const row of table.rawRows) row.push('');
    project.corrections.push({operation:'calculate',...formula,name:col.name});
    name.value='';
    render();
  };
}
