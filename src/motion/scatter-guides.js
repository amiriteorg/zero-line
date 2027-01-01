import {clamp} from './data.js';

// Ordinary least squares on observations in their original units.
export function regression(points){
  if(points.length<2) return;
  const x=points.reduce((s,p)=>s+p[0],0)/points.length;
  const y=points.reduce((s,p)=>s+p[1],0)/points.length;
  const xx=points.reduce((s,p)=>s+(p[0]-x)**2,0);
  if(!xx) return;
  const slope=points.reduce((s,p)=>s+(p[0]-x)*(p[1]-y),0)/xx;
  const intercept=y-slope*x;
  const round=v=>Number(v.toPrecision(5));
  const equation='y = '+round(slope)+'x'+(intercept?' '+(intercept<0?'−':'+')+' '+round(Math.abs(intercept)):'');
  return {slope,intercept,equation};
}

export function guides(f,x,y){
  const {data,plan,c}=f;
  const o=plan.project.options;
  const a=data.xScale,b=plan.scale;
  const zone=String(o.zone||'').split(',').map(Number);
  if(zone.length===4&&zone.every(Number.isFinite)){
    const [l,r,t,u]=zone.map((n,i)=>i<2?clamp(n,a.min,a.max):clamp(n,b.min,b.max));
    if(r>l&&u>t) f.rect(x(l),y(u),x(r)-x(l),y(t)-y(u),c.blue,.13,{role:'zone'});
  }
  function line(l,r,m,q,role){
    if(m){
      const ends=[(b.min-q)/m,(b.max-q)/m];
      l=Math.max(l,Math.min(...ends));
      r=Math.min(r,Math.max(...ends));
    }
    if(l<r) f.line(x(l),y(l*m+q),x(r),y(r*m+q),c.quiet,1.3,.85,{role});
  }
  if(o.equality) line(a.min,a.max,1,0,'equality');
  if(o.trend){
    const points=data.series.map(s=>s.points[Math.floor(f.time)]).filter(Boolean);
    const fit=regression(points);
    const values=points.map(p=>p[0]);
    if(fit) line(Math.min(...values),Math.max(...values),fit.slope,fit.intercept,'regression');
  }
  if(f.end){
    const size=Math.min((f.right-f.left)*.29,(f.bottom-f.top)*.46,172);
    f.text(f.when,(f.left+f.right)/2,(f.top+f.bottom)/2,size,c.ink,'middle',
      {opacity:.085,weight:650,role:'watermark'});
    f.items.unshift(f.items.pop());
  }
}
