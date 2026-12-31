import {advances} from './advances.js';
import {clamp,mix} from './data.js';

export function palette(night){
  return night?{
    page:'#0b0b0d',ink:'#f1f0ec',quiet:'#94949c',hair:'#26262b',blue:'#5b8def',
    Wind:'#5b8def',Solar:'#f4aa43',Hydro:'#2bc5ae',Bioenergy:'#bd8bf2','Other renewables':'#62bb93',
    Coal:'#85858d',Gas:'#b4b4bb','Other fossil':'#686870',Nuclear:'#dfded8'
  }:{
    page:'#fbf9f4',ink:'#18181b',quiet:'#636369',hair:'#dedbd3',blue:'#2457ad',
    Wind:'#255cb8',Solar:'#b76300',Hydro:'#007e73',Bioenergy:'#8353bc','Other renewables':'#458667',
    Coal:'#55555d',Gas:'#88888d','Other fossil':'#a7a5a1',Nuclear:'#3c3b39'
  };
}

export function width(text,size,mono=false){
  let em=0;
  for(const c of String(text)) em+=mono?.62:advances[c]??1;
  return Math.ceil(em*size*1.025);
}
export function wrap(text,max,size){
  const lines=[];
  let row='';
  for(const word of String(text||'').trim().split(/\s+/)){
    if(row&&width(row+' '+word,size)>max){
      lines.push(row);
      row='';
    }
    if(row) row+=' ';
    for(const c of word){
      if(row&&width(row+c,size)>max){
        lines.push(row);
        row='';
      }
      row+=c;
    }
  }
  if(row) lines.push(row);
  return lines;
}
export function color(c,name,i,selected){
  if(Object.hasOwn(c,name)&&!['page','hair','quiet','ink','blue'].includes(name)) return c[name];
  return i===selected?c.blue:[c.quiet,'#77777f','#a4a4ab',c.ink,'#64646c'][i%5];
}

export function spring(t){
  const x=clamp(t)*8;
  return (1-(1+x)*Math.exp(-x))/(1-9*Math.exp(-8));
}

export function curve(points){
  if(!points.length) return [];
  const path=[points[0]];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i];
    const prev=points[i-1];
    const mid=(prev[0]+x)*.5;
    path.push([mid,prev[1],mid,y,x,y]);
  }
  return path;
}

// Absolute CSS pixels, one retained description for canvas, SVG and film.
// Path segments are either endpoints or two control points and an endpoint.
export function scene(w,h,night){
  const c=palette(night);
  const items=[],targets=[],controls=[];
  function shape(points,stroke,size=1,opacity=1,fill=null,attrs={}){
    if(points.length) items.push({type:'path',points,stroke,size,opacity,fill,...attrs});
  }
  const line=(x,y,u,v,stroke,size,opacity,attrs)=>shape([[x,y],[u,v]],stroke,size,opacity,null,attrs);
  function dot(x,y,r,fill,opacity=1,attrs={}){
    if(r>0) items.push({type:'dot',x,y,r,fill,opacity,...attrs});
  }
  function text(label,x,y,size,fill=c.ink,align='start',extra={}){
    items.push({type:'text',label:String(label),x,y,size,fill,align,...extra});
  }
  function rect(x,y,width,height,fill,opacity=1,attrs={}){
    items.push({type:'rect',x,y,width,height,fill,opacity,...attrs});
  }
  function target(x,y,index,name,value,extra={}){
    targets.push({x,y,index,name,value,...extra});
  }
  function control(id,x,y,width,height,label){
    controls.push({id,x,y,width,height,label});
  }
  return {w,h,c,night,items,targets,controls,line,shape,text,rect,dot,target,control};
}

function inside(rings,x,y){
  let hit=false;
  for(const ring of rings){
    let [a,b]=ring.at(-1);
    for(const [u,v] of ring){
      if((b>y)!==(v>y)&&x<a+(u-a)*(y-b)/(v-b)) hit=!hit;
      a=u;
      b=v;
    }
  }
  return hit;
}

export function selectPoint(targets,x,y,limit=36){
  let best,vertex;
  let snap=Math.min(limit,3);
  for(const t of targets){
    // A rounded pointer coordinate near a vertex must not select the
    // far endpoint of the following segment.
    if(t.observation!=null){
      const distance=Math.hypot(x-t.x,y-t.y);
      if(distance<snap){
        snap=distance;
        vertex=t;
      }
    }
    if(t.rings&&inside(t.rings,x,y)) return t;
    let d=Math.hypot(Math.max(0,Math.abs(x-t.x)-(t.span||0)),Math.max(0,Math.abs(y-t.y)-(t.half||0)));
    if(t.segment){
      const [a,b]=t.segment;
      const dx=t.x-a,dy=t.y-b;
      const u=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1));
      d=Math.min(d,Math.hypot(x-a-dx*u,y-b-dy*u));
    }
    if(d<limit){
      limit=d;
      best=t;
    }
  }
  return vertex||best;
}

// Reserve each label's height before moving it toward its preferred centre.
export function distribute(rows,top,bottom,gap){
  let space=rows.reduce((s,d)=>s+d.height,0)+gap*(rows.length-1);
  let edge=top;
  for(const row of rows){
    row.y=clamp(row.ideal-row.height/2,edge,bottom-space)+row.height/2;
    edge=row.y+row.height/2+gap;
    space-=row.height+gap;
  }
}
export function fraction(i,count){
  return count<=1?0:i/(count-1);
}
export function yearX(f,i){
  return mix(f.left,f.right,fraction(i,f.data.years.length));
}
