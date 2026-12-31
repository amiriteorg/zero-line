import {round} from './layout.js';

export function range(row,{lower,upper}){
  const lo=row[lower],hi=row[upper];
  return Number.isFinite(lo)&&Number.isFinite(hi)&&lo<=hi?[lo,hi]:[];
}

export function paintIntervals(ctx,x,y,color){
  let low=[],high=[];
  function flush(){
    if(low.length>1){
      const shape=[...low,...high.reverse()];
      ctx.add(`<polygon class="interval" points="${shape.join(' ')}" fill="${color}" opacity=".18"/>`);
    }
    low=[];
    high=[];
  }
  ctx.rows.forEach((row,i)=>{
    const [a,b]=range(row,ctx.o);
    if(a===undefined) return flush();
    low.push([round(x(i)),round(y(a))]);
    high.push([round(x(i)),round(y(b))]);
  });
  flush();
}
