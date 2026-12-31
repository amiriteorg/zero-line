import {fmt} from './layout.js';

export function inspectLines(root,project){
  const grid=root.querySelector('.grid');
  if(!grid) return;
  const {rows,columns}=project.table;
  const svg=root.querySelector('svg');
  const output=document.createElement('output');
  output.className='reading';
  output.hidden=true;
  root.append(output);
  function show(index){
    const row=rows[index];
    const strings=columns.slice(1).map((c,i)=>c.name+' '+fmt(row[i+1],project.options.percent?' %':''));
    output.textContent=[row[0],...strings].join('\n');
    output.style.left=index<rows.length/2?'auto':'6px';
    output.style.right=index<rows.length/2?'6px':'auto';
    output.style.top='12%';
    output.hidden=false;
  }
  function point(e){
    const rect=grid.getBoundingClientRect();
    const fraction=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
    show(Math.round(fraction*(rows.length-1)));
  }
  svg.onpointermove=svg.onpointerdown=point;
  svg.onpointerleave=e=>{
    if(e.pointerType==='mouse') output.hidden=true;
  };
}
