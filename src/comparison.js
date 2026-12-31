import {across} from './suggest.js';
import {measure,round,domain,wrap} from './layout.js';
import {escapeHTML as esc} from './data.js';

const both=row=>Number.isFinite(row[1])&&Number.isFinite(row[2]);

export function changes(ctx){
  const {w,pad,rows,top,text,line,add,columns,colors,muted,ink,unit,o,bg,number,value}=ctx;
  const last=across(ctx.project.table)?columns.length-1:2;
  const data=rows.map(r=>[r[0],r[1],r[last]]).filter(both).sort((a,b)=>(b[2]-b[1])-(a[2]-a[1]));
  const {min,max,ticks}=domain(data.flatMap(r=>r.slice(1,3)));
  const amount=([,a,b])=>value(a,1,'')+' → '+value(b,last,'');
  const nameWidth=Math.max(0,...data.map(r=>measure(r[0])))+15;
  const amountWidth=Math.max(0,...data.map(r=>measure(amount(r))))+15;
  const inset=Math.max(...ticks.map(v=>measure(ctx.tick(v,1,''))))/2;
  const narrow=w-2*pad-nameWidth-amountWidth<150;
  const left=pad+(narrow?inset:Math.max(inset,nameWidth));
  const right=w-pad-(narrow?inset:Math.max(inset,amountWidth));
  const x=v=>left+(v-min)*(right-left)/(max-min);
  let y=top;
  for(const s of wrap((columns[1]?.name||'')+' → '+(columns[last]?.name||'')+unit,w-2*pad)){
    text(pad,y,s,muted);
    y+=20;
  }
  const axis=y;
  const spacing=(right-left)/(ticks.length-1);
  const stride=Math.max(1,Math.ceil((inset*2+8)/spacing));
  const visible=ticks.filter((v,i)=>i===ticks.length-1||(i%stride===0&&ticks.length-1-i>=stride));
  for(const v of visible) text(x(v),axis,ctx.tick(v,1,''),muted,'middle',12,'class="xtick"');
  y+=25;
  data.forEach(row=>{
    const [name,a,b]=row;
    if(narrow){
      const separate=amountWidth>(w-2*pad)*.55;
      const lines=wrap(name,w-2*pad-(separate?0:amountWidth));
      for(const s of lines){
        text(pad,y,s,ink,'start',12,'class="category"');
        y+=18;
      }
      if(separate) y+=18;
      text(w-pad,y-18,amount(row),ink,'end',12,'class="amount"');
    }else{
      text(pad,y+4,name,ink,'start',12,'class="category"');
      text(w-pad,y+4,amount(row),ink,'end',12,'class="amount"');
    }
    for(const v of visible) line(x(v),y-(narrow?7:14),x(v),y+(narrow?7:13));
    const c=colors[0];
    line(x(a),y,x(b),y,c,`class="change" data-start="${a}" data-end="${b}" stroke-width="2"`);
    add(`<circle cx="${round(x(a))}" cy="${y}" r="3" stroke="${c}" fill="${bg}"/>`);
    const head=round(x(b)-Math.sign(b-a)*Math.min(7,Math.abs(x(b)-x(a))));
    if(o.kind==='dots') add(`<circle cx="${round(x(b))}" cy="${y}" r="4" fill="${c}"/>`);
    else add(`<polygon points="${head},${y-4} ${round(x(b))},${y} ${head},${y+4}" fill="${c}"/>`);
    y+=narrow?28:27;
  });
  return y-6;
}

function regression(data){
  const mean=i=>data.reduce((sum,row)=>sum+row[i],0)/data.length;
  const x=mean(1),y=mean(2);
  const variance=data.reduce((s,r)=>s+(r[1]-x)**2,0);
  if(!variance) return;
  const slope=data.reduce((s,r)=>s+(r[1]-x)*(r[2]-y),0)/variance;
  return v=>y+slope*(v-x);
}

export function scatter(ctx){
  const {w,pad,rows,top,text,line,add,columns,colors,muted,ink,o,bg,number}=ctx;
  const data=rows.filter(both).sort((a,b)=>b[3]-a[3]);
  const dx=domain(data.map(r=>r[1]),true),dy=domain(data.map(r=>r[2]),true);
  const radius=w<450?14:w>=1000&&data.length>=5?16:24;
  const widthX=Math.max(...dx.ticks.map(v=>measure(ctx.tick(v,1,''))));
  const widthY=Math.max(...dy.ticks.map(v=>measure(ctx.tick(v,2,''))));
  const left=pad+Math.max(57,widthY+radius+6,widthX/2);
  const right=w-pad-Math.max(radius,widthX/2);
  const start=top+36,bottom=start+355;
  const x=v=>left+(v-dx.min)*(right-left)/(dx.max-dx.min);
  const y=v=>bottom-(v-dy.min)*(bottom-start)/(dy.max-dy.min);
  text(pad,top,columns[2]?.name,muted);
  const title=columns[1]?.name.replace('%','percent');
  text(right,bottom+52,title,muted,'end');
  const stride=Math.max(1,Math.min(dx.ticks.length-1,Math.ceil((widthX+6)*(dx.ticks.length-1)/(right-left))));
  for(const [i,v] of dx.ticks.entries()) if(i%stride===0) text(x(v),bottom+31,ctx.tick(v,1,''),muted,'middle',12,'class="xtick"');
  for(const v of dy.ticks){
    line(left,y(v),right,y(v));
    text(left-radius-5,y(v)+4,ctx.tick(v,2,''),muted,'end',12,'class="ytick"');
  }
  const predict=regression(data);
  if(o.trend&&predict) line(left,y(predict(dx.min)),right,y(predict(dx.max)),ink,'class="trend" stroke-dasharray="6 4"');
  const trendY=px=>y(predict(dx.min+(px-left)*(dx.max-dx.min)/(right-left)));
  const circles=data.map(([name,a,b,z])=>({
    name,a,b,z:Number.isFinite(z)?z:null,x:x(a),y:y(b),r:!Number.isFinite(z)?4:radius*Math.sqrt(Math.max(0,z)/(data[0][3]||1))
  }));
  for(const c of circles){
    add(`<circle class="bubble" data-x="${c.a}" data-y="${c.b}" data-size="${c.z??''}" cx="${round(c.x)}" cy="${round(c.y)}" r="${round(c.r)}" fill="${colors[0]}" stroke="${bg}"><title>${esc(c.name)}</title></circle>`);
  }
  const taken=[];
  for(const c of circles){
    const len=measure(c.name);
    const gap=c.r+5;
    const anchors=[[gap,0],[-gap-len,0],[-len/2,-gap-8],[-len/2,gap+8],[gap,-15],[gap,15],[-gap-len,-15],[-gap-len,15]];
    if(!taken.length){
      for(const lift of [28,42,56,70]){
        for(const shift of [0,-len/2,-len]) anchors.push([shift,-lift],[shift,lift]);
      }
    }
    for(const [a,b] of anchors){
      const l=c.x+a,r=l+len,t=c.y+b-10,d=t+20;
      if(l<left-3||r>w-pad||t<start-12||d>bottom+14) continue;
      if(o.trend&&predict&&Math.min(trendY(l),trendY(r))<=d&&Math.max(trendY(l),trendY(r))>=t) continue;
      if(taken.some(box=>l<=box.r&&r>=box.l&&t<=box.d&&d>=box.t)) continue;
      if(circles.some(q=>q.x+q.r+2>=l&&q.x-q.r-2<=r&&q.y+q.r+2>=t&&q.y-q.r-2<=d)) continue;
      taken.push({l,r,t,d});
      const anchor=a===-len/2?'middle':a<0?'end':'start';
      const tx=anchor==='middle'?c.x:anchor==='end'?r:l;
      if(Math.abs(b)>=28) line(c.x,c.y+Math.sign(b)*gap,Math.max(l,Math.min(c.x,r)),c.y+b-Math.sign(b)*10,muted);
      text(tx,t+14,c.name,ink,anchor,12,'class="country"');
      break;
    }
  }
  return bottom+56;
}
