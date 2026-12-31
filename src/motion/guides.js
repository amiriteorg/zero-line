import {range} from '../intervals.js';
import {horizontal} from '../time.js';
import {wrap} from './scene.js';
import {mix} from './data.js';

// Keep annotations indexed by the original rows even when the time axis
// has sorted their display order.
export function guides(f){
  const {project}=f.plan;
  const {table,options:o}=project;
  if(!f.data.series[0]?.column) return ()=>{};
  const axis=horizontal(table,o.language);
  const notes=[o,...o.notes||[]].filter(n=>n.note).flatMap(n=>{
    const row=n.anchor||0;
    const column=n.noteSeries||f.data.series[0].column;
    const value=table.rows[row]?.[column];
    if(!Number.isFinite(value)||!f.data.series.some(s=>s.column===column)) return [];
    return [{row,column,value,caption:n.note+' ('+axis.label(row)+', '+table.columns[column].name+')'}];
  });
  const size=f.phone?13:15;
  for(const [i,n] of notes.entries()){
    const lines=wrap((i+1)+'. '+n.caption,f.w-2*f.pad,size);
    for(const label of lines){
      f.text(label,f.pad,f.top,size,f.c.ink,'start',{role:'annotation'});
      f.top+=size+5;
    }
  }
  if(notes.length) f.top+=29;
  return (left,y)=>{
    const x=row=>mix(left,f.right,axis.at(row));
    f.plot={left,right:f.right,axis};
    if(o.band){
      const [a,b]=o.band.map(x);
      f.rect(Math.min(a,b),f.top,Math.abs(a-b),f.bottom-f.top,f.c.blue,.14,{role:'band'});
    }
    if(f.data.interval){
      const low=[],high=[];
      function flush(){
        if(low.length>1) f.shape([...low,...high.reverse()],null,0,.17,f.c.blue,{role:'interval'});
        low.length=high.length=0;
      }
      for(const row of f.data.order){
        const [a,b]=range(table.rows[row],o);
        if(a==null) flush();
        else{
          low.push([x(row),y(a)]);
          high.push([x(row),y(b)]);
        }
      }
      flush();
    }
    if(Number.isFinite(o.reference)){
      const py=y(o.reference);
      f.line(left,py,f.right,py,f.c.ink,1.3,1,{role:'reference'});
      f.text(f.tick(o.reference),left+6,py-10,12,f.c.ink,'start',{mono:true,halo:4,role:'comparison'});
    }
    const sorted=notes.map((n,i)=>({...n,i})).sort((a,b)=>x(a.row)-x(b.row));
    let end=left-24;
    for(const [j,n] of sorted.entries()){
      const px=x(n.row);
      const py=y(n.value);
      const cx=end=Math.max(end+24,Math.min(px,f.right-24*(notes.length-j-1)));
      const cy=f.top-20;
      f.line(cx,cy,px,py,f.c.quiet,1,.95,{role:'leader'});
      f.dot(px,py,4,f.c.blue);
      f.dot(cx,cy,10,f.c.ink);
      f.text(n.i+1,cx,cy,12,f.c.page,'middle',{role:'note',mono:true});
    }
  };
}
