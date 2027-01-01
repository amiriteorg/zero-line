import {at,mix,sum} from './data.js';
import {color,distribute,wrap} from './scene.js';

function nodes(names,totals,f,space,scale){
  const size=f.phone?(f.state.inset?13:11):14;
  const rows=names.map((name,i)=>({name,i,lines:wrap(name,space,size)}));
  const spare=f.bottom-f.top-sum(totals)*scale;
  const gap=spare/Math.max(1,rows.length-1);
  let y=f.top+(rows.length===1?spare/2:0);
  for(const node of rows){
    node.lo=y;
    node.extent=totals[node.i]*scale;
    node.next=y;
    node.ideal=y+node.extent/2;
    node.height=node.lines.length*(size+2);
    y+=node.extent+gap;
  }
  distribute(rows,f.top,f.bottom,4);
  return {rows,scale};
}

// Straight progression of x along a smoothstep curve gives the particles
// the same centreline as the two cubic edges of the ribbon.
export function flow(f){
  const {c,data,phone,grow,time,state,bottom}=f;
  const values=data.links.map(l=>at(l.values,time));
  const total=sum(values);
  const leftTotals=data.series.map(()=>0);
  const rightTotals=data.destinations.map(()=>0);
  data.links.forEach(({from,to},i)=>{
    leftTotals[from]+=values[i];
    rightTotals[to]+=values[i];
  });
  const selected=state.focus;
  const count=leftTotals.length;
  const size=phone?(f.state.inset?13:11):14;
  const space=phone?Math.min(96,f.w*.225):Math.min(170,f.w*.17);
  const x0=f.left+space+12,x1=f.right-space-12;
  const cap=f.top;
  f.top+=phone?61:44;
  // Leave identical space for the values on both sides. Only gaps vary.
  const height=f.bottom-f.top;
  const gaps=Math.max(leftTotals.length,rightTotals.length)-1;
  const scale=(height-Math.min(height*.4,gaps*(phone?7:12)))/(total||1);
  const left=nodes(data.series.map(s=>s.name),leftTotals,f,space,scale);
  const right=nodes(data.destinations,rightTotals,f,space,scale);
  const Y=y=>mix(bottom,y,grow);
  const span=x1-x0;
  const active=({from,to},i)=>selected==null||from===selected||count+to===selected||i+count+rightTotals.length===selected;
  const rays=[];
  data.links.forEach((link,i)=>{
    const {from,to}=link;
    const value=values[i];
    if(!value) return;
    const l=left.rows[from],r=right.rows[to];
    const a=Y(l.next),b=Y(r.next);
    l.next+=value*left.scale;
    r.next+=value*right.scale;
    const d=Y(l.next),e=Y(r.next);
    const on=active(link,i);
    const ink=color(c,l.name,from,f.focus);
    const u=x0+span/3,v=x1-span/3;
    const path=[[x0,a],[u,a,v,b,x1,b],[x1,e],[v,e,u,d,x0,d]];
    f.shape(path,ink,.65,on?(selected==null?.21:.44):.05,ink,{role:'ribbon',record:[from,to,value]});
    const key=count+rightTotals.length+i;
    const name=l.name+' → '+r.name;
    for(let n=1;n<22;n++){
      const t=n/22;
      const s=t*t*(3-2*t);
      const mid=mix(a+d,b+e,s)/2;
      f.target(x0+span*t,mid,key,name,value,{half:mix(d-a,e-b,s)/2});
    }
    const dots=Math.ceil(value/total*(phone?550:2100));
    rays.push({dots,ink,on,i,a,b,d,e});
  });
  for(const {dots,ink,on,i,a,b,d,e} of rays){
    if(!on) continue;
    for(let j=0;j<dots;j++){
      const t=(j*.618034+i*.337+(state.phase??0)*(.8+(j%13)*.045))%1;
      const s=t*t*(3-2*t);
      const v=.07+.86*((j*.41421356+i*.173)%1);
      const y=mix(mix(a,d,v),mix(b,e,v),s);
      f.dot(x0+span*t,y,(phone?.78:1.04)*grow,ink,.95);
    }
  }
  for(const [side,list] of [left,right].entries()){
    const x=side?x1:x0;
    let last=-Infinity;
    for(const node of list.rows){
      const i=side?count+node.i:node.i;
      const lit=selected===i||data.links.some((l,j)=>values[j]&&active(l,j)&&(side?l.to:l.from)===node.i);
      const ink=side?c.ink:color(c,node.name,node.i,f.focus);
      const value=(side?rightTotals:leftTotals)[node.i];
      f.rect(x-(side?0:4),Y(node.lo),4,node.extent*grow,ink,lit?1:.33,{role:side?'to':'from',record:[node.i,value]});
      const center=Y(node.y);
      if(grow>.12&&center-node.height/2>last+3&&center+node.height/2<=bottom+.01){
        last=center+node.height/2;
        const tx=x+(side?11:-11);
        const first=center-(node.lines.length-1)*(size+2)/2;
        node.lines.forEach((s,j)=>f.text(s,tx,first+j*(size+2),size,lit?c.ink:c.quiet,side?'start':'end',{weight:560}));
        f.target(tx,center,i,node.name,value,{half:node.height/2});
        f.target(x,Y(node.ideal),i,node.name,value,{half:node.extent*grow/2});
      }
    }
  }
  const picked=selected==null?null:f.targets.find(t=>t.index===selected);
  if(picked){
    const value=f.format(picked.value,selected<count&&data.unit==='%'?'pp':data.unit);
    const lines=wrap(picked.name+'   '+value,f.right-f.left,phone?14:16);
    lines.slice(0,2).forEach((line,j)=>f.text(line,f.left,cap+6+j*19,phone?14:16,c.blue,'start',{role:'value',weight:600}));
  }
}
