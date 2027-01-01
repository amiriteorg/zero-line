import {width} from './scene.js';

const rules=new Set(['guide','grid','reference','median-line']);
function bounds(t){
  const w=width(t.label,t.size,t.mono);
  const x=t.x-w*(t.align==='end'?1:t.align==='middle'?.5:0);
  return {left:x-3,right:x+w+3,top:t.y-t.size*.65-2,bottom:t.y+t.size*.65+2};
}

// Split straight guides behind labels in the drawing itself. This also
// protects transparent exports, where a solid background would show.
export function clearRules(f){
  if(!f.items.some(t=>rules.has(t.role))) return;
  const labels=f.items.filter(t=>t.type==='text'&&t.role!=='watermark').map(bounds).sort((a,b)=>a.top-b.top);
  // Skip labels above each short grid segment on long lists of bars.
  const height=labels.reduce((max,b)=>Math.max(max,b.bottom-b.top),0);
  const result=[];
  for(const t of f.items){
    if(!rules.has(t.role)){
      result.push(t);
      continue;
    }
    const [[x,y],[u,v]]=t.points;
    const vertical=x===u;
    const point=a=>vertical?[x,a]:[a,y];
    const end=vertical?v:u;
    let start=vertical?y:x;
    const cuts=[];
    let lo=0,hi=labels.length;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(labels[mid].top<y-height) lo=mid+1;
      else hi=mid;
    }
    for(let i=lo;i<labels.length;i++){
      const box=labels[i];
      if(box.top>v) break;
      if(box.bottom<y||box.left>u||box.right<x) continue;
      cuts.push(vertical?[box.top,box.bottom]:[box.left,box.right]);
    }
    if(!cuts.length){
      result.push(t);
      continue;
    }
    for(const [a,b] of cuts.sort((a,b)=>a[0]-b[0])){
      if(a>start) result.push({...t,points:[point(start),point(a)]});
      start=Math.max(start,b);
    }
    if(end>start) result.push({...t,points:[point(start),point(end)]});
  }
  f.items.length=0;
  for(const item of result) f.items.push(item);
}
