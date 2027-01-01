import {wrap} from './sphere.js';

export function spin(canvas,home,render){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let centre=home,drag,speed=0,request,last,dirty=false;
  canvas.style.touchAction='none';
  canvas.style.cursor='grab';
  function move(dx,dy){
    centre=[wrap(centre[0]-dx),Math.max(-90,Math.min(90,centre[1]+dy))];
  }
  function stop(){
    cancelAnimationFrame(request);
    request=0;
    speed=0;
    render(centre,false);
  }
  function step(now){
    request=0;
    if(!drag){
      const dt=Math.min(40,now-last);
      last=now;
      move(speed*dt,0);
      speed*=Math.exp(-dt/240);
    }
    const moving=!!drag||Math.abs(speed)>.004;
    render(centre,moving);
    if(!drag&&moving) request=requestAnimationFrame(step);
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0) return;
    cancelAnimationFrame(request);
    request=0;
    dirty=false;
    speed=0;
    drag=e;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag||drag.pointerId!==e.pointerId) return;
    const k=125/Math.min(canvas.clientWidth,canvas.clientHeight);
    const dx=(e.clientX-drag.clientX)*k;
    const dy=(e.clientY-drag.clientY)*k;
    if(!dx&&!dy) return;
    speed=Math.max(-.35,Math.min(.35,dx/Math.max(10,e.timeStamp-drag.timeStamp)));
    move(dx,dy);
    dirty||=Math.abs(dx)+Math.abs(dy)>.6;
    drag=e;
    request||=requestAnimationFrame(step);
  };
  canvas.onpointercancel=canvas.onpointerup=e=>{
    if(!drag) return;
    if(e.timeStamp-drag.timeStamp>100||reduced.matches||e.type==='pointercancel') speed=0;
    drag=null;
    last=performance.now();
    request||=requestAnimationFrame(step);
  };
  canvas.onclick=e=>{
    if(dirty) e.stopPropagation();
  };
  function key(e){
    const map={ArrowLeft:[12,0],ArrowRight:[-12,0],ArrowUp:[0,12],ArrowDown:[0,-12]};
    if(e.shiftKey) return false;
    if(Object.hasOwn(map,e.key)) move(...map[e.key]);
    else if(e.key==='Home') centre=home;
    else if(e.key!==' '&&e.key!=='Escape') return false;
    e.preventDefault();
    stop();
    return true;
  }
  return {key,get active(){return drag||request;},destroy:()=>cancelAnimationFrame(request)};
}
