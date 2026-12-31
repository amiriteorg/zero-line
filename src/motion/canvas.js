const strokes=new WeakMap();
function trace(path,points){
  path.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++){
    const p=points[i];
    if(p.length===6) path.bezierCurveTo(p[0],p[1],p[2],p[3],p[4],p[5]);
    else path.lineTo(p[0],p[1]);
  }
}

export function paint(ctx,frame,scale=1,dy=0){
  const {w,h,items,c}=frame;
  ctx.setTransform(scale,0,0,scale,0,-dy*scale);
  ctx.globalAlpha=1;
  ctx.fillStyle=c.page;
  ctx.fillRect(0,0,w,h);
  ctx.lineJoin='round';
  ctx.textBaseline='middle';
  let batch=null;
  function flush(){
    if(batch) ctx.fill();
    batch=null;
  }
  for(const item of items){
    const {type,x,y,r,size,fill,stroke,opacity=1}=item;
    if(type==='dot'){
      if(!batch||batch.fill!==fill||batch.opacity!==opacity){
        flush();
        batch=item;
        ctx.globalAlpha=opacity;
        ctx.fillStyle=fill;
        ctx.beginPath();
      }
      ctx.moveTo(x+r,y);
      ctx.arc(x,y,r,0,Math.PI*2);
      continue;
    }
    flush();
    ctx.globalAlpha=opacity;
    if(type==='region'){
      let path=strokes.get(item.rings);
      if(!path){
        path=new Path2D();
        for(const ring of item.rings){
          trace(path,ring);
          path.closePath();
        }
        strokes.set(item.rings,path);
      }
      ctx.save();
      ctx.translate(0,item.base*(1-item.grow));
      ctx.scale(1,item.grow);
      ctx.fillStyle=fill;
      ctx.fill(path,'evenodd');
      ctx.strokeStyle=stroke;
      ctx.lineWidth=size;
      ctx.stroke(path);
      ctx.restore();
    }else if(type==='text'){
      const {mono,align,label,weight=500,halo}=item;
      ctx.font=weight+' '+size+'px '+(mono?'"Geist Mono",monospace':'"Host Grotesk",sans-serif');
      ctx.textAlign=align==='middle'?'center':align;
      if(halo){
        ctx.lineWidth=halo;
        ctx.strokeStyle=c.page;
        ctx.strokeText(label,x,y);
      }
      ctx.fillStyle=fill;
      ctx.fillText(label,x,y);
    }else if(type==='rect'){
      ctx.fillStyle=fill;
      ctx.fillRect(x,y,item.width,item.height);
    }else{
      if(item.fixed){
        let path=strokes.get(item.points);
        if(!path){
          path=new Path2D();
          trace(path,item.points);
          strokes.set(item.points,path);
        }
        ctx.lineWidth=size;
        ctx.strokeStyle=stroke;
        ctx.stroke(path);
        continue;
      }
      ctx.beginPath();
      trace(ctx,item.points);
      if(fill){
        if(item.fade){
          const gradient=ctx.createLinearGradient(...item.fade);
          gradient.addColorStop(0,fill);
          gradient.addColorStop(1,fill+'00');
          ctx.fillStyle=gradient;
        }else ctx.fillStyle=fill;
        ctx.fill();
      }
      if(stroke){
        ctx.lineWidth=size;
        ctx.strokeStyle=stroke;
        ctx.stroke();
      }
    }
  }
  flush();
  ctx.globalAlpha=1;
}
