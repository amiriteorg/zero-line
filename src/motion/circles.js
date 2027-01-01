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

// A faded dark party colour can vanish on the night background. Lift
// the printed colours in the example, preserving explicit editor choices.
function nightTint(hex){
  return hex.replace(/[a-f0-9]{2}/gi,pair=>{
    const value=parseInt(pair,16);
    return Math.round(value+(255-value)*.34).toString(16);
  });
}

export function parts(f){
  f.noBaseline=true;
  const {data,c,phone,grow}=f;
  const seats=data.kind==='seats';
  const coalition=seats&&f.plan.project.options.coalition;
  const font=f.state.story&&!phone?15:12;
  const columns=phone?2:3;
  const rows=Math.ceil(data.series.length/columns);
  const step=Math.min(226,(f.right-f.left)/columns);
  if(!f.state.story) room(f,rows*23+(seats?230:160));
  let edge=f.bottom-rows*23-12;
  if(coalition&&f.state.story) f.top=5;
  const x=f.w/2;
  const span=coalition&&phone?Math.max(1,(f.w-101)/2):(f.right-f.left)*.48;
  const height=seats&&!coalition?edge-f.top-94:(edge-f.top)/(seats?1.26:2);
  const radius=Math.max(1,Math.min(span,height));
  if(seats&&!coalition) edge-=Math.max(0,height-radius)/2;
  const y=seats?edge-24:(edge+f.top)/2;
  const palette=f.night?['#84cff7','#d6e5ec','#7ba295','#f2ca89','#d78c75','#8775b0','#96a6ca','#52809b','#a89b94']:
    ['#145cab','#8eb5cb','#267e73','#d6a652','#af5549','#765a89','#8596b2','#345064','#988375'];
  const colours=seats?seatColours(data.series,f.plan.project.options):palette;
  const partySize=coalition?font:phone?13:15;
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
    f.text('Majority '+majority,x,y+12,Math.max(13,font),c.ink,'middle',{weight:600});
    f.text(data.total,x,y-Math.min(28,radius*.14),Math.min(29,radius*.16),c.ink,'middle',{weight:640});
  }
  let n=0,lit=0;
  const threshold=coalition?Math.floor(grow*(coalition.length+1)):0;
  for(const [i,s] of data.series.entries()){
    const v=s.values[0];
    const tint=coalition&&f.night&&!f.plan.project.options.seatColors?.[s.name];
    const ink=tint?nightTint(colours[i]):colours[i];
    const record=[i];
    if(seats){
      const size=radius*.415/Math.sqrt(data.total);
      const rank=coalition?coalition.indexOf(s.name):-1;
      const active=!coalition||rank>=0&&rank<threshold;
      if(active) lit+=v;
      if(coalition&&v){
        const {a}=positions[n+Math.floor(v/2)];
        const [u,t]=polar(x,y,radius*1.1,a);
        const w=width(s.name,font);
        const align=a<-.65?1:a>.65?0:.5;
        const left=Math.max(2,Math.min(u-w*align,f.w-w-2));
        let ty=t;
        while(labels.some(p=>Math.abs(p.y-ty)<font+3&&p.right>left-6&&p.left<left+w+6)) ty-=font+4;
        labels.push({left,right:left+w,y:ty,label:s.name});
      }else if(v&&v>=data.total*.07){
        const {a}=positions[n+Math.floor(v/2)];
        const [u,t]=polar(x,y,radius+8,a);
        const label=short(s.name,f.w*.4,partySize);
        const w=width(label,partySize);
        const left=Math.max(6,Math.min(u-w/2,f.w-w-6));
        // Lift the whole label clear of the arc, even where a long
        // name reaches back towards the middle of the chamber.
        const dx=Math.max(0,Math.abs(left+w/2-x)-w/2-4);
        let ty=y-Math.sqrt(Math.max(0,radius**2-dx**2))-17;
        while(labels.some(p=>Math.abs(p.y-ty)<18&&p.right>left-8&&p.left<left+w+8)) ty-=19;
        if(ty>=f.top-12){
          labels.push({left,right:left+w,y:ty,label});
          f.line(u,t,Math.min(left+w,Math.max(left,u)),ty+9,ink,1.3);
        }
      }
      for(let j=0;j<v;j++){
        const {r,a}=positions[n+j];
        const p=polar(x,y,r,a);
        if(coalition||n+j<data.total*grow) f.dot(...p,size,ink,active?1:f.night?.67:.36,{role:'seat',record});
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
    const text=short(s.name,step-40-width(f.format(v),font,true),font);
    f.rect(l,top-5,10,10,ink);
    f.text(text,l+15,top,font,c.ink,'start',{role:'name'});
    f.text(f.format(v),l+step-17,top,font,c.ink,'end',{mono:true,role:'value'});
  }
  if(coalition){
    const target=Math.floor(data.total/2)+1;
    const length=Math.min(300,radius*1.55);
    const top=edge+rows*23+14;
    f.line(x-length/2,top,x+length/2,top,c.hair,5);
    f.line(x-length/2,top,x-length/2+length*lit/data.total,top,c.blue,5);
    const mark=x-length/2+target*length/data.total;
    f.line(mark,top-6,mark,top+6,c.ink,1.5);
    f.text(lit+' of '+data.total,x,top+18,font,c.ink,'middle',{role:'coalition',mono:true});
  }
  for(const p of labels){
    f.text(p.label,p.left,p.y,partySize,c.ink,'start',{weight:630,halo:4,role:'party'});
  }
}

// The winter peak is much further from zero than the summer minimum.
// Fit the full record once in Cartesian space, keeping one radial scale
// and allowing each month label to sit just beyond its local envelope.
function iceExtent(data,max,w,h){
  const n=data.count;
  const peaks=[];
  for(let i=0;i<n;i++) peaks[i]=.19+.81*Math.max(0,...data.series.map(s=>s.values[i]))/(max||1);
  const points=peaks.map((v,i)=>polar(0,0,v,tau*i/n));
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
  const outer=Math.min((w-56)/(r-l),(h-62)/(b-t));
  const x=(w-(l+r)*outer)/2,y=(h-(t+b)*outer)/2;
  const edge=points.map(([u,v])=>[x+outer*u,y+outer*v]);
  function month(i,label,font){
    const a=tau*i/12;
    const half=width(label,font)/2+1;
    const start=peaks[Math.round(i*n/12)]*outer;
    for(let d=12;d<=54;d++){
      const [u,v]=polar(x,y,start+d,a);
      const tx=Math.max(half,Math.min(w-half,u));
      const ty=Math.max(font,Math.min(h-font,v));
      if(!edge.some(([p,q])=>Math.abs(p-tx)<half+2&&Math.abs(q-ty)<font*.65+3)) return [tx,ty];
    }
    return polar(x,y,start+18,a);
  }
  return {outer,x,y,month};
}

export function cycle(f){
  f.noBaseline=true;
  const {data,c,phone,plan,grow}=f;
  if(data.count>=365&&f.state.story){
    f.top=6;
    f.bottom=f.h-6;
  }
  const font=phone?(f.state.story?12:11):f.state.story?15:13;
  const min=Math.min(0,plan.scale.min);
  const max=data.count>=365?data.series.reduce((peak,s)=>Math.max(peak,...s.values),0):Math.max(0,plan.scale.max);
  const ice=data.count>=365&&f.state.story&&min===0?iceExtent(data,max,f.w,f.h):null;
  const x=ice?.x??f.w/2,y=ice?.y??(f.top+f.bottom)/2;
  const outer=ice?.outer??Math.max(10,Math.min(f.right-f.left-54,f.bottom-f.top-34)/2);
  const radius=v=>outer*(.19+.81*(v-min)/(max-min||1));
  const n=data.count;
  const at=(i,v)=>polar(x,y,radius(v*grow),tau*i/n);
  const daily=n>=365,hours=n===24;
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    const label=hours?String(i*2).padStart(2,'0'):months[i].slice(0,3);
    const [u,v]=ice?ice.month(i,label,font):polar(x,y,outer+15,a);
    const edge=ice?Math.hypot(u-x,v-y)-13:outer;
    f.line(...polar(x,y,radius(min),a),...polar(x,y,edge,a),c.hair,.7);
    f.text(label,u,v,font,c.quiet,'middle',{role:'month'});
  }
  const selected=plan.project.options.highlight?f.focus:data.series.length-1;
  for(const [i,s] of data.series.entries()){
    const lit=i===selected;
    const newest=daily&&i===data.series.length-1;
    const ink=lit?c.blue:newest?c.ink:c.quiet;
    const opacity=daily?.09+.54*i/data.series.length:.58;
    let path=[];
    function flush(){
      if(path.length>1) f.shape(path,ink,lit?2.5:newest?1.8:1.1,lit||newest?1:opacity,null,{role:'cycle',record:[i]});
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
    if(newest&&i!==selected&&s.values.some(Number.isFinite)){
      const j=s.values.indexOf(Math.min(...s.values.filter(Number.isFinite)));
      const p=at(j,s.values[j]);
      f.dot(...p,3,c.ink);
      f.text(s.name,p[0]-8,p[1]+14,font,c.ink,'end',{halo:4,role:'recent'});
    }
    flush();
  }
  f.shape(arc(x,y,radius(0),0,tau),c.ink,1.2,1,null,{role:'zero-ring'});
  f.text('0',x,y-radius(0),font,c.ink,'middle',{halo:4});
  const focus=data.series[selected];
  if(data.kind==='cycle'){
    f.text(short(focus.name,outer*.65,font),x,y,font,c.blue,'middle',{weight:620,role:'name'});
    const j=focus.values.indexOf(Math.min(...focus.values.filter(Number.isFinite)));
    if(daily&&j>=0){
      const p=at(j,focus.values[j]);
      f.dot(...p,4,c.blue,1,{role:'minimum'});
      f.text(f.format(focus.values[j]),x,y+17,font,c.ink,'middle',{halo:4,role:'value'});
    }
  }
}
