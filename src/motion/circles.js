import {seatColours} from './seat-colours.js';
import {width} from './scene.js';
import {room} from './layout.js';
import {months} from '../calendar.js';
import {short} from './axes.js';

const tau=2*Math.PI;
const polar=(x,y,r,a)=>[x+r*Math.sin(a),y-r*Math.cos(a)];
function arc(x,y,r,a,b){
  const n=Math.max(2,Math.ceil(Math.abs(b-a)*36));
  return Array.from({length:n+1},(_,i)=>polar(x,y,r,a+(b-a)*i/n));
}

export function parts(f){
  f.noBaseline=true;
  const {data,c,phone,grow}=f;
  const seats=data.kind==='seats';
  const columns=phone?2:3;
  const rows=Math.ceil(data.series.length/columns);
  const step=Math.min(226,(f.right-f.left)/columns);
  room(f,rows*23+(seats?230:160));
  const edge=f.bottom-rows*23-12;
  const x=f.w/2;
  const radius=Math.max(1,Math.min((f.right-f.left)*.48,(edge-f.top)/(seats?1.26:2)));
  const y=seats?edge-24:(edge+f.top)/2;
  const palette=f.night?['#84cff7','#d6e5ec','#7ba295','#f2ca89','#d78c75','#8775b0','#96a6ca','#52809b','#a89b94']:
    ['#145cab','#8eb5cb','#267e73','#d6a652','#af5549','#765a89','#8596b2','#345064','#988375'];
  const colours=seats?seatColours(data.series,f.plan.project.options):palette;
  const labels=[];
  const positions=[];
  if(seats){
    const layers=Math.max(1,Math.round(Math.sqrt(data.total/4)));
    const radii=Array.from({length:layers},(_,i)=>radius*(.37+.63*(i+.5)/layers));
    const sum=radii.reduce((a,b)=>a+b);
    let used=0,part=0;
    for(const r of radii){
      part+=r;
      const n=Math.round(data.total*part/sum)-used;
      for(let j=0;j<n;j++) positions.push({r,a:Math.PI*((j+.5)/n-.5)});
      used+=n;
    }
    positions.sort((p,q)=>p.a-q.a||p.r-q.r);
    const majority=Math.floor(data.total/2)+1;
    const a=0;
    for(const [i,p] of positions.entries()){
      // Split the central aisle between the last minority seat and the majority.
      p.a=p.a*.957+(i<majority-1?-.033:.033);
    }
    f.shape([polar(x,y,radius*.32,a),polar(x,y,radius*1.04,a)],c.ink,1.3,1,null,{role:'majority'});
    f.text('Majority '+majority,x,y+12,13,c.ink,'middle',{weight:600});
    f.text(data.total,x,y-Math.min(28,radius*.14),Math.min(29,radius*.16),c.ink,'middle',{weight:640});
  }
  let n=0;
  for(const [i,s] of data.series.entries()){
    const v=s.values[0],ink=colours[i];
    const record=[i];
    if(seats){
      const size=radius*.415/Math.sqrt(data.total);
      if(v&&v>=data.total*.07){
        const {a}=positions[n+Math.floor(v/2)];
        const [u,t]=polar(x,y,radius*.72,a);
        const label=short(s.name,radius*.66,13);
        const w=width(label,13);
        const left=Math.max(f.left,Math.min(u-w/2,f.right-w));
        if(!labels.some(p=>Math.abs(p.y-t)<20&&p.right>left-6&&p.left<left+w+6)){
          labels.push({left,right:left+w,y:t,label});
        }
      }
      for(let j=0;j<v;j++){
        const {r,a}=positions[n+j];
        const p=polar(x,y,r,a);
        if(n+j<data.total*grow) f.dot(...p,size,ink,1,{role:'seat',record});
        f.target(...p,i,s.name,v);
      }
    }else if(v>0){
      const a=n*tau/data.total,b=a+v*tau*grow/data.total;
      const inner=data.kind==='ring'?radius*.62:0;
      f.shape([...arc(x,y,radius,a,b),...arc(x,y,inner,b,a),polar(x,y,radius,a)],c.page,2,1,ink,{role:'slice',record});
      f.target(...polar(x,y,(radius+inner)/2,(a+b)/2),i,s.name,v);
    }
    n+=v;
    const l=x-columns*step/2+i%columns*step;
    const top=edge+21+Math.floor(i/columns)*23;
    const text=short(s.name,step-40-width(f.format(v),12,true),12);
    f.rect(l,top-5,10,10,ink);
    f.text(text,l+15,top,12,c.ink,'start',{role:'name'});
    f.text(f.format(v),l+step-17,top,12,c.ink,'end',{mono:true,role:'value'});
  }
  for(const p of labels){
    f.text(p.label,p.left,p.y,13,c.ink,'start',{weight:630,halo:4,role:'party'});
  }
}

export function cycle(f){
  f.noBaseline=true;
  const {data,c,phone,plan,grow}=f;
  const x=f.w/2,y=(f.top+f.bottom)/2;
  const outer=Math.max(10,Math.min(f.right-f.left-54,f.bottom-f.top-34)/2);
  const min=Math.min(0,plan.scale.min),max=Math.max(0,plan.scale.max);
  const radius=v=>outer*(.19+.81*(v-min)/(max-min||1));
  const n=data.count;
  const at=(i,v)=>polar(x,y,radius(v*grow),tau*i/n);
  const daily=n>=365,hours=n===24;
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    const label=hours?String(i*2).padStart(2,'0'):months[i].slice(0,3);
    f.line(...polar(x,y,radius(min),a),...polar(x,y,outer,a),c.hair,.7);
    f.text(label,...polar(x,y,outer+15,a),phone?11:13,c.quiet,'middle',{role:'month'});
  }
  const selected=plan.project.options.highlight?f.focus:data.series.length-1;
  for(const [i,s] of data.series.entries()){
    const lit=i===selected;
    const ink=lit?c.blue:c.quiet;
    let path=[];
    function flush(){
      if(path.length>1) f.shape(path,ink,lit?2.3:1.1,lit?1:daily?.23:.58,null,{role:'cycle',record:[i]});
      path=[];
    }
    function connect(j,v){
      if(n===12&&path.length){
        const prev=s.values[j-1];
        for(let k=1;k<16;k++) path.push(at(j-1+k/16,prev+(v-prev)*k/16));
      }
      path.push(at(j,v));
    }
    for(const [j,v] of s.values.entries()){
      if(v==null){
        flush();
        continue;
      }
      const p=at(j,v);
      if(data.kind==='radial'){
        const a=tau*(j-.4)/n,b=tau*(j+.4)/n;
        f.shape([...arc(x,y,radius(v*grow),a,b),...arc(x,y,radius(0),b,a)],null,0,1,v<0?c.quiet:ink,{role:'radial',record:[j]});
      }else connect(j,v);
      f.target(...p,i,s.name,v,{sourceRow:j});
    }
    if(path.length&&s.values[0]!=null&&grow===1) connect(n,s.values[0]);
    flush();
  }
  f.shape(arc(x,y,radius(0),0,tau),c.ink,1.2,1,null,{role:'zero-ring'});
  f.text('0',x,y-radius(0),11,c.ink,'middle',{halo:4});
  const focus=data.series[selected];
  if(data.kind==='cycle'){
    f.text(short(focus.name,outer*.65,13),x,y,13,c.blue,'middle',{weight:620,role:'name'});
    const j=focus.values.indexOf(Math.min(...focus.values.filter(Number.isFinite)));
    if(daily&&j>=0){
      const p=at(j,focus.values[j]);
      f.dot(...p,4,c.blue,1,{role:'minimum'});
      f.text(f.format(focus.values[j]),x,y+17,12,c.ink,'middle',{halo:4,role:'value'});
    }
  }
}
