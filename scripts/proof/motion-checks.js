// This runs in the proof page. Its only inputs are the vector export,
// painted canvas and the browser's own font metrics.
export function inspect(svg){
  const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
  document.body.append(root);
  const w=+root.getAttribute('width'),h=+root.getAttribute('height');
  const issues=[];
  const ctx=document.createElement('canvas').getContext('2d');
  function luminance(hex){
    const c=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255);
    const [r,g,b]=c.map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b+.05;
  }
  const page=root.querySelector('rect').getAttribute('fill');
  let minimum=Infinity;
  const boxes=[];
  const vectorBoxes=[];
  for(const el of root.querySelectorAll('text')){
    const label=el.textContent;
    const attr=k=>el.getAttribute(k);
    const size=+attr('font-size');
    if(!label||size<11) issues.push('small '+label);
    const {x,y,width,height}=el.getBBox();
    if(x<0||y<0||x+width>w||y+height>h) issues.push('clip '+label);
    for(const b of vectorBoxes){
      if(b.x<x+width&&x<b.right&&b.y<y+height&&y<b.bottom) issues.push('SVG overlap '+b.label+' / '+label);
    }
    vectorBoxes.push({label,x,y,right:x+width,bottom:y+height});
    const family=attr('font-family').split(',')[0];
    ctx.font=attr('font-weight')+' '+size+'px "'+family+'"';
    ctx.textBaseline='middle';
    ctx.textAlign=attr('text-anchor')==='middle'?'center':attr('text-anchor');
    const ink=ctx.measureText(label);
    const box={
      label,left:+attr('x')-ink.actualBoundingBoxLeft,right:+attr('x')+ink.actualBoundingBoxRight,
      top:+attr('y')-ink.actualBoundingBoxAscent,bottom:+attr('y')+ink.actualBoundingBoxDescent
    };
    if(box.left<0||box.top<0||box.right>w||box.bottom>h) issues.push('canvas clip '+label);
    for(const b of boxes){
      if(b.left<box.right&&box.left<b.right&&b.top<box.bottom&&box.top<b.bottom) issues.push('overlap '+b.label+' / '+label);
    }
    boxes.push(box);
    let bg=page;
    if(attr('class')==='part'){
      const bar=el.previousElementSibling;
      const b=bar.getBBox();
      if(bar.localName!=='rect'||b.x>x||b.x+b.width<x+width||b.y>y||b.y+b.height<y+height) issues.push('label outside part '+label);
      bg=bar.getAttribute('fill');
    }
    if(attr('class')==='code'){
      const dot=el.previousElementSibling;
      const alpha=+dot.getAttribute('opacity');
      const ink=dot.getAttribute('fill');
      bg='#'+[1,3,5].map(i=>{
        const byte=s=>parseInt(s.slice(i,i+2),16);
        return Math.round(byte(ink)*alpha+byte(page)*(1-alpha)).toString(16).padStart(2,'0');
      }).join('');
    }
    const ratio=luminance(attr('fill'))/luminance(bg);
    minimum=Math.min(minimum,Math.max(ratio,1/ratio));
  }
  const dots=[...root.querySelectorAll('circle.country,circle.light')].map(e=>({
    x:+e.getAttribute('cx'),y:+e.getAttribute('cy'),r:+e.getAttribute('r')
  })).sort((a,b)=>a.x-b.x);
  const countries=!!root.querySelector('.country');
  for(const [i,p] of dots.entries()){
    if(p.x-p.r<0||p.x+p.r>w||p.y-p.r<0||p.y+p.r>h) issues.push('dot clipped');
    for(let j=i+1;j<dots.length&&dots[j].x-p.x<p.r+dots[j].r;j++){
      const q=dots[j];
      if(Math.hypot(q.x-p.x,q.y-p.y)<p.r+q.r) issues.push('colliding dots');
    }
    if(countries){
      for(const b of boxes){
        const dx=Math.max(0,b.left-p.x,p.x-b.right);
        const dy=Math.max(0,b.top-p.y,p.y-b.bottom);
        if(Math.hypot(dx,dy)<p.r&&!/^[A-Z]{3}$/.test(b.label)) issues.push('covered '+b.label);
      }
    }
  }
  root.remove();
  return {issues:[...new Set(issues)],minimum,labels:boxes.length};
}

export function timings(w,h){
  const work=[],times=[],samples=[];
  let i=0;
  window.stats=null;
  function tick(now){
    const start=performance.now();
    window.stage.show(i%5,w,h,true,(i%31)/31,i%3,1,i/60);
    if(i>=10){
      const ms=performance.now()-start;
      work.push(ms);
      samples.push({frame:i,chart:window.stage.view.scene.data.kind,ms,mode:i%3,time:i%31});
      times.push(now);
    }
    if(++i<71){
      requestAnimationFrame(tick);
      return;
    }
    const fps=60000/(times.at(-1)-times[0]);
    const sorted=work.slice().sort((a,b)=>a-b);
    window.stats={fps,slow:samples.filter(s=>s.ms>=8),p95:sorted[Math.floor(sorted.length*.95)],max:sorted.at(-1),
      mean:work.reduce((a,b)=>a+b)/work.length};
  }
  requestAnimationFrame(tick);
}
