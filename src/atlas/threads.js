import {vector,horizon} from './sphere.js';

export function threads({rows,columns},kind){
  const years=[...new Set(rows.map(r=>r[1]))].sort((a,b)=>a-b);
  const series=[];
  for(const [name,year,peak,path] of rows){
    if(!Number.isInteger(year)||!Number.isFinite(peak)||typeof path!=='string') return;
    const points=[];
    for(const fix of path.split(' ')){
      const [x,y,wind]=fix.split('/').map(Number);
      if(![x,y,wind].every(Number.isFinite)||Math.abs(x)>1800||Math.abs(y)>900) return;
      points.push({p:vector([x/10,y/10]),wind});
    }
    // Keep every storm while dragging. Use a short path in its peak
    // colour until release restores the individual fixes and wind bands.
    const high=points.findIndex(p=>p.wind===peak);
    const stride=Math.ceil(points.length/5);
    const outline=points.filter((p,i)=>i===high||i===points.length-1||i%stride===0);
    series.push({name,values:[peak],coords:[155,9],points,outline,stamp:year});
  }
  return {years,series,measure:columns[2],unit:'kt',kind,threads:true};
}
export function weave(f,m){
  const colours=f.night?['#647d91','#55bcdb','#5ce5ca','#fde496','#ff945f']:['#8e9ba8','#327699','#138975','#ae631a','#b5341e'];
  for(const s of f.data.series){
    if(s.step>f.time) continue;
    let last,ink,path=[];
    function flush(){
      if(path.length>1) f.shape(path,ink,m.moving?.7:.84,.62,null,{role:'thread'});
      path=[];
    }
    const turning=f.state.turning;
    for(const fix of turning?s.outline:s.points){
      const p=fix.p;
      const wind=turning?s.values[0]:fix.wind;
      const next=m.view(p);
      const colour=colours[!wind?0:wind<34?1:wind<64?2:wind<96?3:4];
      if(last&&(last[2]>=0||next[2]>=0)){
        if(colour!==ink) flush();
        ink=colour;
        if(!path.length) path.push(m.pixel(last[2]<0?horizon(last,next):last));
        path.push(m.pixel(next[2]<0?horizon(last,next):next));
        if(next[2]<0) flush();
      }
      last=next;
    }
    flush();
  }
  if(f.state.turning) f.text('Peak wind while turning',m.x,f.top+14,11,f.c.ink,'middle',{halo:3});
  const pos=m.pixel(m.view(vector([m.centre[0],0])));
  f.text('Equator',pos[0],pos[1],11,f.c.ink,'middle',{role:'equator',halo:3});
  const y=f.bottom+13;
  colours.slice(1).forEach((colour,i)=>{
    const x=m.x+(i-1.5)*61;
    f.rect(x-28,y,56,3,colour);
    f.text(['< 34','34–63','64–95','96+'][i],x,y+14,11,f.c.ink,'middle',{mono:true});
  });
}
