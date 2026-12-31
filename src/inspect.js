import {horizontal} from './time.js';
import {formatter,measures} from './numbers.js';

export function inspectLines(root,project){
  const grid=root.querySelector('.grid');
  if(!grid) return;
  const axis=horizontal(project.table,project.options.language);
  const {value}=formatter(project);
  const {rows}=project.table;
  const {lines}=measures(project);
  const svg=root.querySelector('svg');
  const output=document.createElement('output');
  output.className='reading';
  output.hidden=true;
  root.append(output);
  let current=0;
  svg.setAttribute('tabindex','0');
  output.setAttribute('aria-live','polite');
  function show(index){
    current=index;
    const row=rows[index];
    const strings=lines.map(c=>c.name+' '+value(row[c.i],c.i));
    output.textContent=[axis.label(index),...strings].join('\n');
    output.style.left=index<rows.length/2?'auto':'6px';
    output.style.right=index<rows.length/2?'6px':'auto';
    output.style.top='12%';
    output.hidden=false;
  }
  function point(e){
    const rect=grid.getBoundingClientRect();
    const fraction=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
    show(axis.nearest(fraction));
  }
  svg.onfocus=()=>show(current);
  svg.onblur=()=>output.hidden=true;
  svg.onkeydown=e=>{
    if(e.key==='Escape') output.hidden=true;
    if(!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    const step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
    show(Math.max(0,Math.min(rows.length-1,current+step)));
  };
  svg.onpointermove=svg.onpointerdown=point;
  svg.onpointerleave=e=>{
    if(e.pointerType==='mouse') output.hidden=true;
  };
}
