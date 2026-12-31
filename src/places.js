import {measure} from './layout.js';

// Sample horizontal spans inside the projected polygon, including holes.
// This avoids putting an island group's name in the ocean at its centroid.
export function widestSpan(rings,box){
  const [left,top,right,bottom]=box;
  let best;
  for(let y=top+10;y<bottom-10;y+=3){
    const hits=[];
    for(const ring of rings){
      let [a,b]=ring.at(-1);
      for(const [x,z] of ring){
        if((b<=y&&z>y)||(z<=y&&b>y)) hits.push(a+(x-a)*(y-b)/(z-b));
        a=x;
        b=z;
      }
    }
    hits.sort((a,b)=>a-b);
    for(let i=1;i<hits.length;i+=2){
      const start=Math.max(left,hits[i-1]),end=Math.min(right,hits[i]);
      const span=end-start;
      if(span>0&&(!best||span>best.span)) best={span,x:(start+end)/2,y};
    }
  }
  return best;
}

export function placeNames(ctx,candidates,top,bottom){
  const {w,pad,text,bg,ink}=ctx;
  const box=[pad,top,w-pad,bottom];
  const taken=[];
  const positions=candidates.map(({rings,name})=>({name,...widestSpan(rings,box)}));
  for(const {name,x,y,span} of positions.filter(p=>p.span).sort((a,b)=>b.span-a.span)){
    const half=measure(name)/2+3;
    if(span<half||x-half<pad||x+half>w-pad) continue;
    if(taken.some(other=>Math.abs(other.x-x)<other.half+half&&Math.abs(other.y-y)<19)) continue;
    taken.push({x,y,half});
    text(x,y+4,name,ink,'middle',12,`class="place" stroke="${bg}" stroke-width="3" paint-order="stroke" stroke-linejoin="round" pointer-events="none"`);
  }
}
