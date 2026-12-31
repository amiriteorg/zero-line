import {escapeHTML as esc} from './data.js';

export function controls(project,update){
  const {options:o,table}=project;
  const panel=document.querySelector('#chart-options');
  panel.replaceChildren();
  function choice(key,label,items){
    const wrapper=document.createElement('label');
    wrapper.innerHTML=esc(label)+'<select id="'+key+'">'+items.map(([v,s])=>`<option value="${esc(v)}">${esc(s)}</option>`).join('')+'</select>';
    const el=wrapper.lastChild;
    el.value=o[key]??items[0][0];
    el.onchange=()=>update(key,items[el.selectedIndex][0]);
    panel.append(wrapper);
  }
  function toggle(key,label){
    const wrapper=document.createElement('label');
    wrapper.innerHTML=`<input type="checkbox" id="${key}"> ${esc(label)}`;
    const el=wrapper.firstChild;
    el.checked=!!o[key];
    el.onchange=()=>update(key,el.checked);
    panel.append(wrapper);
  }
  if(['lines','area','small'].includes(o.kind)){
    choice('focus','Highlight',[[0,'All lines'],...table.columns.slice(1).map((c,j)=>[j+1,c.name])]);
    toggle('join','Join gaps');
  }
  toggle('percent','Show percentages');
}
