import {apportion,at,clamp,mix} from './data.js';
import {color,spring,wrap,width} from './scene.js';

// A dot keeps its ID. Only the excess slots at the top of a shrinking
// column move, and all dates can be reconstructed without a running clock.
export function transfers(data){
  const counts=data.years.map((_,j)=>apportion(data.series.map(s=>s.values[j])));
  const locations=[];
  let groups=counts[0].map(()=>[]);
  let id=0;
  for(const wanted of counts){
    const moving=groups.flatMap((ids,i)=>ids.splice(wanted[i]).reverse());
    const slots=[];
    groups.forEach((ids,i)=>{
      while(ids.length<wanted[i]) ids.push(moving.pop()??id++);
      ids.forEach((key,slot)=>slots[key]={i,slot});
    });
    locations.push(slots);
  }
  return {locations,counts};
}

function avoid(cells,stride,point,pitch,room){
  const near=(x,y)=>{
    const col=Math.floor(x/pitch),row=Math.floor(y/pitch);
    for(let dy=-1;dy<=1;dy++){
      for(let dx=-1;dx<=1;dx++){
        const q=cells[(row+dy)*stride+col+dx];
        if(q&&(x-q.x)**2+(y-q.y)**2<pitch**2) return true;
      }
    }
    return !!cells[row*stride+col];
  };
  if(point.flying&&near(point.x,point.y)){
    for(let i=1;i<1000;i++){
      const r=pitch*Math.sqrt(i);
      const x=point.x+r*Math.cos(i*2.39996);
      const y=point.y+r*Math.sin(i*2.39996);
      if(x<room.left||x>room.right||y<room.top||y>room.bottom||near(x,y)) continue;
      point.x=x;
      point.y=y;
      break;
    }
  }
  cells[Math.floor(point.y/pitch)*stride+Math.floor(point.x/pitch)]=point;
}

export function lights(f){
  const {plan,data,c,time,grow,phone,top}=f;
  const {counts,locations}=plan.lights;
  const n=data.series.length;
  const span=(f.right-f.left)/n;
  const levels=Math.ceil(78/span);
  const size=phone?(f.state.inset?13:11):14;
  const labels=plan.energy.map(i=>wrap(data.series[i].name,span*levels-5,size));
  const labelH=Math.max(...labels.map(l=>l.length))*(size+2)+24;
  const bottom=f.bottom=f.rail-levels*labelH-28;
  const height=bottom-top;
  const max=Math.max(...counts.flat());
  const cols=Math.max(2,Math.ceil(Math.sqrt(max*span*.8/(height*.85))));
  const gap=Math.min(span*.8/cols,height*.86/Math.ceil(max/cols),phone?9:15);
  const cx=i=>f.left+span*(plan.energy.indexOf(i)+.5);
  const index=Math.floor(time);
  const a=locations[index],b=locations[Math.ceil(time)];
  const fraction=time-index;
  const slotX=s=>cx(s.i)+(s.slot%cols-(cols-1)/2)*gap;
  const slotY=s=>bottom-(Math.floor(s.slot/cols)+.65)*gap*grow;
  const points=[],flying=[];
  for(const [id,p] of a.entries()){
    const q=b[id];
    if(p.i===q.i){
      points.push({x:slotX(p),y:slotY(p),i:p.i,id});
      continue;
    }
    const delay=(id*137%503)/503*.25;
    const t=spring(clamp((fraction-delay)/.75));
    const x=mix(slotX(p),slotX(q),t);
    const start=slotY(p),end=slotY(q);
    const apex=Math.max(top+gap,Math.min(start,end)-height*(.18+(id%31)*.009));
    const y=mix(mix(start,apex,t),mix(apex,end,t),t);
    const point={x,y,i:t<.5?p.i:q.i,id,flying:t>0&&t<1};
    (point.flying?flying:points).push(point);
  }
  const pitch=gap*.72*grow;
  const radius=pitch*.475;
  const stride=Math.ceil(f.w/pitch)+2;
  const cells=[];
  const inks=data.series.map((s,i)=>color(c,s.name,i,f.focus));
  if(grow>0){
    for(const p of points.concat(flying)){
      if(flying.length) avoid(cells,stride,p,pitch,f);
      const lit=f.state.focus==null||f.focus===p.i;
      f.dot(p.x,p.y,radius,inks[p.i],lit?1:.22,{role:'light',record:[p.id,p.i]});
    }
  }
  const total=at(data.totals,time);
  for(const [k,i] of plan.energy.entries()){
    const s=data.series[i];
    const share=at(s.values,time)/total*100;
    const x=cx(i);
    const half=Math.max(24,...labels[k].map(s=>width(s,size)/2));
    const center=clamp(x,f.left+half,f.right-half);
    const y=bottom+16+k%levels*labelH;
    const ink=f.state.focus==null||f.focus===i?c.ink:c.quiet;
    if(levels>1) f.line(x,bottom+1,x,y-10,c.hair);
    labels[k].forEach((line,j)=>f.text(line,center,y+j*(size+2),size,ink,'middle',{weight:600,halo:3}));
    f.text(f.format(share,'%',1),center,y+labels[k].length*(size+2)+3,phone?11:13,
      f.state.focus===i?c.blue:c.quiet,'middle',{mono:true,role:'value',halo:3});
    f.target(x,(top+bottom)/2,i,s.name,share,{half:height/2+levels*labelH});
  }
}
