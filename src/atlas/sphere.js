const rad=Math.PI/180;
const R=6371.0088;
const {sin,cos,atan2,asin,acos,hypot}=Math;
export const wrap=x=>x-360*Math.floor((x+180)/360);
export function vector([lon,lat]){
  const p=lat*rad;
  return [cos(p)*cos(lon*rad),cos(p)*sin(lon*rad),sin(p)];
}
export function camera([lon,lat]){
  const [a,b,c,d]=[sin(lon*rad),cos(lon*rad),sin(lat*rad),cos(lat*rad)];
  return ([x,y,z])=>[-a*x+b*y,c*(b*x+a*y)-d*z,d*(b*x+a*y)+c*z];
}
function angle(a,b){
  return 2*asin(Math.min(1,hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])/2));
}
export const distance=(a,b)=>R*angle(vector(a),vector(b));
export function route(a,b,t){
  const u=vector(a),v=vector(b);
  const arc=angle(u,v);
  if(!arc) return a;
  if(Math.PI-arc<1e-8) return destination(a,0,t*Math.PI*R);
  const [x,y,z]=u.map((p,i)=>p*sin((1-t)*arc)+v[i]*sin(t*arc));
  return [atan2(y,x)/rad,atan2(z,hypot(x,y))/rad];
}
export function destination([lon,lat],bearing,km){
  const p=lat*rad,t=bearing*rad,d=km/R;
  const y=asin(sin(p)*cos(d)+cos(p)*sin(d)*cos(t));
  return [wrap(lon+atan2(sin(t)*sin(d)*cos(p),cos(d)-sin(p)*sin(y))/rad),y/rad];
}

// Apparent solar longitude, obliquity and Greenwich sidereal angle.
// Input is UTC. The subsolar point is the centre of the lit hemisphere.
export function sun(date){
  const n=Date.parse(date)/86400000-10957.5;
  const g=(357.528+.9856003*n)*rad;
  const l=(280.46+.9856474*n+1.915*sin(g)+.02*sin(2*g))*rad;
  const e=(23.439-.0000004*n)*rad;
  return [wrap(atan2(cos(e)*sin(l),cos(l))/rad-280.46061837-360.98564736629*n),asin(sin(e)*sin(l))/rad];
}

export function horizon(a,b){
  const t=a[2]/(a[2]-b[2]);
  const x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);
  const r=hypot(x,y);
  return [x/r,y/r,0];
}

// Replace each hidden run by an arc of the limb, never a chord. Natural
// Earth splits date-line islands and has no hemispheric land polygons.
export function globeRing(ring,view){
  const out=[];
  let a=view(ring.at(-1)),last,first;
  function limb(b){
    const from=atan2(last[1],last[0]);
    const d=atan2(last[0]*b[1]-last[1]*b[0],last[0]*b[0]+last[1]*b[1]);
    const steps=Math.ceil(Math.abs(d)*72);
    for(let i=1;i<steps;i++){
      const t=from+d*i/steps;
      out.push([cos(t),sin(t)]);
    }
  }
  for(const p of ring){
    const b=view(p);
    if((a[2]<0)!==(b[2]<0)){
      const hit=horizon(a,b);
      if(b[2]<0) last=hit;
      else if(last) limb(hit);
      else first=hit;
      out.push(hit);
    }
    if(b[2]>=0) out.push(b);
    a=b;
  }
  if(first) limb(first);
  return out;
}
