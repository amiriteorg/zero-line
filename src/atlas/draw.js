import {facing,hidden} from './framing.js';
import {clock} from './data.js';
import {room} from '../motion/layout.js';
import {weave} from './threads.js';
import {camera,vector,wrap,destination,sun,horizon} from './sphere.js';
import {land,polygon} from './land.js';
import {width,wrap as lines} from '../motion/scene.js';
import {short} from '../motion/axes.js';

const rad=Math.PI/180;
const range=n=>Array.from({length:n+1},(_,i)=>i);
const ramp=['#48a2c6','#4ab5af','#ead37a','#f08d51','#e84b48'];

function projection(f){
  const {fit}=f.plan.atlas;
  const home=facing(f.plan.atlas,f.time);
  const o=f.plan.project.options;
  const globe=f.data.kind==='globe';
  const centre=f.state.rotation||[home[0]+(globe?(1-f.grow)*70:0),home[1]];
  const view=camera(centre);
  const x=f.w/2,y=(f.top+f.bottom)/2;
  const r=Math.max(2,Math.min(f.right-f.left,f.bottom-f.top)/2-5);
  const pixel=([a,b])=>[x+a*r,y+b*r];
  const zoom=Math.max(1,Math.min(36,+o.zoom||1));
  const cos=!fit&&zoom===1?1:Math.max(.2,Math.cos(centre[1]*rad));
  const w=f.right-f.left,h=f.bottom-f.top;
  const period=fit?360*Math.min(Math.max(40,w-86)/Math.max(.4,fit.span),Math.max(40,h-80)*cos/Math.max(.4,fit.height)):
    o.fitRoutes?Math.min(w*13,h*16):Math.min(w,h*2)*zoom;
  const flat=([lon,lat])=>[x+wrap(lon-centre[0])*period/360,y+(centre[1]-lat)*period/(360*cos)];
  const box=[Math.max(f.left,x-period/2),Math.max(f.top,flat([0,90])[1]),
    Math.min(f.right,x+period/2),Math.min(f.bottom,flat([0,-90])[1])];
  const project=p=>globe?view(vector(p)):flat(p);
  const inside=([u,v,z])=>globe?z>=0:u>=box[0]&&u<=box[2]&&v>=box[1]&&v<=box[3];
  const screen=p=>globe?pixel(p):p;
  const sea=f.night?'#0c2437':'#dcebf0';
  const soil=f.night?'#486574':'#adc6bd';
  return {x,y,r,pixel,project,screen,view,globe,flat,period,box,inside,centre,sea,soil,cos,
    moving:f.state.turning||f.grow<1||f.state.playing};
}

// Break at both the limb and the flat map seam. Shift opposite routes to
// their own right in screen space, returning to the ports at both ends.
function trace(f,m,points,stroke,size,role,opacity=1,offset=0){
  let path=[],a;
  function flush(){
    if(path.length>1){
      if(offset){
        const src=path;
        path=src.map(([x,y],i)=>{
          const [u,v]=src[Math.max(0,i-1)], [p,q]=src[Math.min(i+1,src.length-1)];
          const k=offset*Math.sin(Math.PI*i/(src.length-1))/(Math.hypot(p-u,q-v)||1);
          return [x-(q-v)*k,y+(p-u)*k];
        });
      }
      f.shape(path,stroke,size,opacity,null,{role});
      if(role==='route'){
        const i=Math.max(1,Math.floor(path.length*.72));
        const [x,y]=path[i],[u,v]=path[i-1];
        const d=Math.atan2(y-v,x-u),s=4+size;
        const wing=t=>[x-s*Math.cos(d+t),y-s*Math.sin(d+t)];
        f.shape([[x+s*.55*Math.cos(d),y+s*.55*Math.sin(d)],wing(.6),wing(-.6)],null,0,1,stroke,{role:'arrowhead'});
      }
    }
    path=[];
  }
  for(const p of points){
    const b=m.project(p);
    if(a&&m.globe&&(a[2]<0)!==(b[2]<0)) path.push(m.pixel(horizon(a,b)));
    if(a&&!m.globe&&Math.abs(a[0]-b[0])>m.period/2) flush();
    if(m.inside(b)) path.push(m.screen(b));
    else flush();
    a=b;
  }
  flush();
}

function night(f,m,date){
  if(date?.length===16) date+='Z';
  if(!date||!Number.isFinite(Date.parse(date))) return;
  const [a,b,z]=m.view(vector(sun(date)));
  const d=Math.atan2(b,a);
  // A semicircle on the limb and the projected terminator ellipse.
  const path=[];
  for(const side of [1,z]){
    for(const i of range(180)){
      const t=(side===1?i:180-i)*rad;
      const x=-side*Math.sin(t),y=Math.cos(t);
      path.push(m.pixel([x*Math.cos(d)-y*Math.sin(d),y*Math.cos(d)+x*Math.sin(d)]));
    }
  }
  f.shape(path,null,0,.54,'#020713',{role:'night'});
}

function base(f,m){
  const {x,y,r,sea,box:[l,t,u,b]}=m;
  if(m.globe){
    for(let i=8;i>0;i--) f.dot(x,y,r+i,'#53b7f4',.042);
    f.dot(x,y,r,sea,1,{role:'ocean'});
  }else f.rect(l,t,u-l,b-t,sea);
  land(f,m);
  const step=m.moving?6:2;
  if(m.globe){
    for(let lon=-180;lon<180;lon+=30){
      trace(f,m,range(180/step).map(i=>[lon,i*step-90]),f.c.page,.7,'graticule',.33);
    }
    for(let lat=-60;lat<=60;lat+=30){
      trace(f,m,range(360/step).map(i=>[i*step-180,lat]),f.c.page,lat?.65:1,'graticule',.33);
    }
    night(f,m,f.plan.project.options.sunDate);
    return;
  }
  // The inset and ruler sit outside the data rectangle.
  if(f.state.story&&f.plan.project.options.fitRoutes) return;
  const {coarse}=f.plan.project.features||{};
  const w=Math.min(92,f.w*.23),h=w/2;
  const left=f.right-w,top=f.bottom+5;
  f.rect(left,top,w,h,sea,1,{role:'locator'});
  const inset=([lon,lat])=>[left+w*(lon/360+.5),top+h*(.5-lat/180)];
  for(const {geometry:g} of coarse||[]){
    const rings=g.type==='Polygon'?g.coordinates:g.coordinates.flat();
    for(const ring of rings) if(ring.length>6) f.shape(ring.map(inset),null,0,1,m.soil);
  }
  f.dot(...inset(m.centre),3,f.c.blue);
  const px=m.period/(40030.23*m.cos);
  const km=[5000,2000,1000,500,200,100,50,20,10,5,2,1].find(v=>v*px<Math.min(135,w*1.6))||1;
  if(m.period>36*(f.right-f.left)) f.text('Approximate coast',f.left,top+40,11,f.c.quiet);
  f.line(f.left,top+9,f.left+km*px,top+9,f.c.ink,2,1,{role:'scale'});
  f.text(km+' km at centre',f.left,top+24,11,f.c.quiet);
}

function labels(f,places){
  const taken=[];
  const power=f.plan.project.options.fitRoutes;
  const font=f.phone?12:power?16:12;
  const imports=new Map(f.data.series.map(s=>[s.name,s.values[0]/1000]));
  for(const {x,y,name,r} of places){
    const v=power&&imports.get(name);
    const amount=v?(v<.01?'<0.01':v.toFixed(2))+' TWh':'';
    const label=short(name,f.w*.38,font);
    const w=Math.max(width(label,font),width(amount,font));
    const extra=amount?font+4:0;
    const spots=[[x+r+4,y],[x-r-4-w,y],[x-w/2,y-r-10-extra],[x-w/2,y+r+10]];
    if(power){
      for(let d=0;d<150;d+=8){
        for(const u of [x+r+6+d,x-r-6-w-d,x-w/2]){
          for(const v of [y-12-extra-d,y+12+d]) spots.push([Math.min(f.right-w,Math.max(f.left,u)),v]);
        }
      }
    }
    for(const [u,v] of spots){
      if(u<f.left||u+w>f.right||v<f.top+9||v+extra>f.bottom-9) continue;
      if(taken.some(p=>p.v+p.extra+18>v&&p.v<v+extra+18&&p.u<u+w+5&&p.u+p.w>u-5)) continue;
      if(places.some(p=>p.y+p.r+8>v&&p.y-p.r-8<v+extra&&p.x+p.r>u&&p.x-p.r<u+w)) continue;
      if(power){
        const tx=Math.max(u,Math.min(u+w,x));
        const ty=Math.max(v,Math.min(v+extra,y));
        if(Math.hypot(tx-x,ty-y)>17) f.line(x,y,tx,ty,f.c.ink,.8);
        if(amount) f.text(amount,u,v+extra,font,f.c.blue,'start',{halo:4,role:'amount'});
      }
      f.text(label,u,v,font,f.c.ink,'start',{halo:3,role:'place'});
      taken.push({u,v,w,extra});
      break;
    }
  }
}

function routeIndex(f){
  const list=f.data.series.map(s=>s.name+' → '+s.end);
  const rows=lines(list.join('   ·   '),f.right-f.left,13);
  const h=rows.length*18+33;
  room(f,h+240);
  f.bottom-=h;
  rows.forEach((s,i)=>f.text(s,f.left,f.bottom+43+i*18,13,f.c.quiet,'start',{role:'journey'}));
}

export function atlas(f){
  f.noBaseline=true;
  const {data,c,plan}=f;
  const o=plan.project.options;
  const signed=data.series.some(s=>s.values[0]<0);
  if(data.kind==='locator') f.bottom-=54;
  if(f.state.story&&!f.state.inset) f.top=4;
  if(data.threads&&f.state.story) f.top=26;
  if(o.fitRoutes&&f.state.story){
    f.left=f.top=0;
    f.right=f.w;
    f.bottom=f.h;
  }
  if(data.tracks||signed) f.top+=20;
  const index=data.kind==='globe'&&data.links;
  if(index) routeIndex(f);
  const m=projection(f);
  if(index){
    const n=data.series.filter(s=>hidden(s,m.view)).length;
    const label=n+' of '+data.series.length+(data.series.length===1?' route is':' routes are')+' on the other side';
    f.text(n?label:'All routes in view',m.x,f.bottom+19,13,c.ink,'middle',{role:'visibility'});
  }
  f.rotation=m.centre;
  base(f,m);
  if(data.threads) return weave(f,m);
  const negative=f.night?'#ff9866':'#b4481d';
  if(signed){
    f.dot(f.left+5,f.top-9,4,f.night?'#78d9ff':c.blue);
    f.text('Positive',f.left+15,f.top-9,12,c.ink,'start',{role:'sign'});
    f.dot(f.left+95,f.top-9,4,negative);
    f.text('Negative',f.left+105,f.top-9,12);
  }
  if(o.radiusKm>0){
    const ring=range(180).map(i=>destination(m.centre,2*i,Math.min(o.radiusKm,10000)));
    for(const path of polygon(ring,m)) f.shape(path,c.blue,1.8,.65,null,{role:'radius'});
  }
  const places=new Map();
  function mark(coords,name,i,r,fill,v){
    const p=m.project(coords);
    if(!m.inside(p)) return;
    const [x,y]=m.screen(p);
    places.set(name,{x,y,r,name});
    f.dot(x,y,r+1,c.page,.9);
    f.dot(x,y,r,fill,.92,{role:'marker',record:[i]});
    f.target(x,y,i,name,v,{span:r/2,half:r/2});
  }
  const peak=plan.atlas.peak;
  if(data.tracks){
    ramp.forEach((s,i)=>f.rect(f.left+i*13,f.top-12,13,5,s));
    f.text(short(data.measure.name+' · low to high',f.right-f.left-76,11),f.left+74,f.top-10,11,c.quiet);
  }
  for(const [i,s] of data.series.entries()){
    if(s.step>f.time) continue;
    const v=s.values[0],ratio=Math.abs(v)/peak;
    const colour=v<0?negative:f.night?'#78d9ff':c.blue;
    if(data.tracks){
      const {low,high}=plan.atlas;
      const ink=ramp[Math.floor((v-low)*4/(high-low||1))];
      if(s.previous) trace(f,m,[s.previous.coords,s.coords],ink,3.8,'track');
      const stamp=clock(s.stamp);
      if(!s.previous) mark(s.coords,'Start · '+stamp,i,4,ink,v);
      else if(s.step===Math.floor(f.time)) mark(s.coords,(s.step===f.end?'End · ':'')+stamp,i,6,ink,v);
      else{
        const p=m.project(s.coords);
        if(m.inside(p)) f.target(...m.screen(p),i,s.name,v);
      }
    }else if(s.to){
      const arc=m.globe||f.grow===1?s.arc:s.arc.slice(0,1+Math.floor(f.grow*(s.arc.length-1)));
      trace(f,m,arc,colour,1+5*ratio,'route',.88,o.straight?0:Math.min(15,m.r*.06));
      mark(s.coords,s.name,i,3,colour,v);
      mark(s.to,s.end,i,3,colour,v);
    }else mark(s.coords,s.name,i,Math.max(1,Math.sqrt(ratio)*Math.min(17,m.r*.08)),colour,v);
  }
  if(o.mapNames!==false&&!m.moving){
    const pins=[...places.values()];
    if(o.fitRoutes) pins.sort((a,b)=>Number(b.name==='Italy')-Number(a.name==='Italy'));
    labels(f,pins);
  }
}
