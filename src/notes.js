import {horizontal} from './time.js';
export function dragNotes(root,getProject,update){
  let start;
  function move(el,dx,dy,key=false){
    const {options:o,table}=getProject();
    const id=el.dataset.move;
    const grid=root.querySelector('.grid');
    const last=table.rows.length-1;
    const axis=horizontal(table);
    const startIndex=id==='band'?o.band[0]:o.anchor||0;
    const fraction=axis.at(startIndex)+dx/(grid.x2.baseVal.value-grid.x1.baseVal.value);
    const delta=key?(dx||-dy):axis.nearest(fraction)-startIndex;
    if(id==='reference'){
      const [a,b]=root.querySelectorAll('.ytick');
      const scale=(b.dataset.tick-a.dataset.tick)/(+b.getAttribute('y')-a.getAttribute('y'));
      update(id,o.reference+(key?delta:Math.round(dy*scale)));
    }else if(id==='band'){
      const shift=Math.max(-o.band[0],Math.min(delta,last-o.band[1]));
      update(id,o.band.map(v=>v+shift));
    }else update('anchor',Math.min(last,Math.max(0,(o.anchor||0)+delta)));
    root.querySelector('[data-move="'+id+'"]')?.focus({preventScroll:true});
  }
  root.addEventListener('keydown',e=>{
    if(!e.target.dataset.move||!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    move(e.target,Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'),true);
  });
  root.addEventListener('pointerdown',e=>{
    if(!e.target.dataset.move) return;
    start=e;
    e.target.focus();
    e.target.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointerup',e=>{
    if(!start) return;
    const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY;
    if(Math.hypot(dx,dy)>3) move(start.target,dx,dy);
    start=null;
  });
  root.addEventListener('pointercancel',()=>start=null);
}
