import {journey} from './travel.js';
import {prepare,frame} from '../motion/frame.js';
import {paint} from '../motion/canvas.js';
import {passage,selectedTime,timeAt,yearText} from './transition.js';
import {clamp} from '../motion/data.js';
import {formatter} from '../numbers.js';

function element(parent,tag,cls,text){
  const node=document.createElement(tag);
  node.className=cls;
  if(text!=null) node.textContent=text;
  parent.append(node);
  return node;
}

function showData(dialog,step){
  dialog.replaceChildren();
  const close=element(dialog,'button','','Close');
  close.onclick=()=>dialog.close();
  element(dialog,'h3','',step.title);
  if(step.options.description) element(dialog,'p','',step.options.description);
  const area=element(dialog,'div','records');
  area.tabIndex=0;
  const table=element(area,'table','');
  table.setAttribute('aria-label',step.title);
  const head=table.createTHead().insertRow();
  for(const field of step.table.columns) element(head,'th','',field.name).scope='col';
  const body=table.createTBody();
  const format=formatter(step);
  for(const row of step.table.rows){
    const tr=body.insertRow();
    element(tr,'th','',step.table.rawRows?.[tr.sectionRowIndex]?.[0]??row[0]).scope='row';
    for(let i=1;i<row.length;i++){
      tr.insertCell().textContent=typeof row[i]==='number'?format.cell(row,i):row[i]??'—';
    }
  }
  dialog.showModal();
}

function chapter(pages,project,night){
  const plan=prepare(project);
  const section=element(pages,'article','chapter');
  section.lang=project.options.language;
  const leaf=element(section,'div','leaf');
  const intro=element(leaf,'div','intro');
  element(intro,'h2','',project.title);
  if(project.sentence) element(intro,'p','sentence',project.sentence);
  if(project.subtitle) element(intro,'p','context',project.subtitle);
  const figure=element(leaf,'div','figure');
  figure.setAttribute('role','img');
  figure.setAttribute('aria-label',project.options.description||project.title);
  const credit=element(leaf,'div','credit');
  if(project.footnote) element(credit,'div','',project.footnote);
  if(project.source) element(credit,'div','','Source: '+project.source);
  const years=plan.data.years;
  const time=selectedTime(plan);
  const state={story:true,dense:true,night,time,mode:project.moment?.mode||0,still:true};
  let w,h,scale,last,stamp;
  const picture=(position,grow=1)=>frame(plan,w,h,{...state,time:position,grow});
  function draw(position=time,opacity=1,flight=null,progress=0){
    const key=flight?flight.id+' '+progress:position+' '+opacity;
    if(last===key) return stamp;
    last=key;
    const scene=flight?flight.at(progress):picture(position,plan.data.kind==='globe'?opacity:1);
    stamp=yearText(years,position,scene.items.some(t=>t.role==='value'));
    // Keep only one set of words visible while the marks dissolve.
    const words=flight?Math.abs(1-2*progress):clamp(2*opacity-1);
    intro.style.opacity=credit.style.opacity=String(words);
    if(opacity<1){
      for(const t of scene.items) if(t.type==='text') t.opacity=words/opacity;
    }
    // Long charts stay at reading size and scroll as part of the article.
    const limit=Math.max(1,Math.floor(Math.min(8192/scale,12000000/(w*scale*scale))));
    const count=Math.ceil(scene.h/limit);
    while(figure.childElementCount>count) figure.lastChild.remove();
    for(let i=0;i<count;i++){
      const canvas=figure.children[i]||element(figure,'canvas','');
      const height=Math.min(limit,scene.h-i*limit);
      if(canvas.width!==Math.round(w*scale)) canvas.width=Math.round(w*scale);
      if(canvas.height!==Math.round(height*scale)) canvas.height=Math.round(height*scale);
      canvas.style.height=height+'px';
      const ctx=canvas.getContext('2d');
      paint(ctx,scene,scale,i*limit);
      if(opacity<1){
        ctx.save();
        ctx.resetTransform();
        ctx.globalCompositeOperation='destination-in';
        ctx.globalAlpha=opacity;
        ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.restore();
      }
    }
    return stamp;
  }
  function size(height){
    w=figure.clientWidth;
    const beside=w<leaf.clientWidth;
    const free=beside?height:height-intro.getBoundingClientRect().height-credit.getBoundingClientRect().height;
    const min=beside?265:['area','lines'].includes(plan.data.kind)?210:320;
    h=Math.max(min,Math.floor(free));
    scale=Math.min(3,window.devicePixelRatio||1);
    last=null;
    draw();
  }
  return {section,leaf,intro,draw,size,picture,plan,time,year:years[time],project};
}

// Offsets are measured in the scroll container, including any extra space
// for tall charts. The same offset always recovers the same drawing.
export function mount(root,charts){
  const night=charts[0].options.night!==false;
  root.classList.toggle('paper',!night);
  root.innerHTML=`<div class="bar meterbar"><span class="counter"></span><div class="marks" aria-hidden="true"></div><span class="year"></span></div>
    <div class="pages" tabindex="0" role="region" aria-label="Scroll through the story"></div>
    <nav class="bar moves" aria-label="Story"><button class="back" aria-label="Previous step">←</button>
    <button class="data">View data</button><button class="next"></button></nav>
    <div class="spoken" aria-live="polite"></div><dialog aria-label="Chart data"></dialog>`;
  const get=selector=>root.querySelector(selector);
  const pages=get('.pages');
  const next=get('.next');
  const back=get('.back');
  const dialog=get('dialog');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const cards=charts.map(step=>chapter(pages,step,night));
  const paths=cards.map((card,i)=>passage(cards[i-1],card));
  const marks=charts.map(()=>element(get('.marks'),'i',''));
  const last=cards.length-1;
  let current=-1,height=0,width=0,pending=0,stills=false,disposed=false;
  let fraction=0;
  function announce(index){
    if(current===index) return;
    current=index;
    const card=cards[index];
    root.dataset.step=String(index+1);
    get('.counter').textContent=(index+1)+' / '+cards.length;
    get('.year').textContent=card.year??'';
    get('.spoken').textContent=[card.project.title,card.project.sentence,card.year].filter(Boolean).join('. ');
    marks.forEach((mark,i)=>mark.className=i===index?'here':i<index?'read':'');
    next.textContent=index===last?'Read again ↺':'Next →';
    back.disabled=index===0;
  }
  function render(){
    pending=0;
    // Some engines apply snap offsets before notifying ResizeObserver.
    // An offset in the new viewport cannot index the old chapter heights.
    if(width!==pages.clientWidth||height!==pages.clientHeight) return resize();
    const y=pages.scrollTop;
    let i=cards.findLastIndex(c=>c.start<=y+.5);
    i=Math.max(0,i);
    const distance=i===last?0:clamp(1-(cards[i+1].start-y)/height);
    const index=distance<.5?i:i+1;
    const active=cards[index];
    fraction=active.extra?clamp((y-active.start)/active.extra):0;
    announce(index);
    if(stills){
      get('.year').textContent=active.year??'';
      return;
    }
    const path=paths[i+1];
    // Fade unlike pictures in place. Once a line chart appears, trace its
    // history. Matching charts use the entire drag to travel between years.
    const flight=path?.flight;
    const tracing=flight&&path.from!==path.to;
    const blend=flight?clamp((distance-.05)/(tracing?.65:.9)):path?.fade?clamp((distance-.2)/.6):0;
    const progress=path?.travel?distance:flight?clamp((distance-.7)/.3):clamp((distance-.5)*2);
    const moving=path&&(path.travel||path.from!==path.to);
    const position=moving?timeAt(path,progress):null;
    const snapped=position!=null&&Math.abs(position-Math.round(position))<.02?Math.round(position):position;
    for(const [j,card] of cards.entries()){
      const opacity=path?.fade&&!flight?(j===i?1-blend:j===i+1?blend:0):Number(j===index);
      card.section.inert=j!==index;
      card.leaf.style.visibility=opacity?'visible':'hidden';
      if(!opacity) continue;
      const shift=j===i?distance*height:(distance-1)*height;
      card.leaf.style.transform='translateY('+shift+'px)';
      const playing=moving&&(path.travel||j===i+1);
      const crossing=flight&&blend>0&&blend<1;
      const label=crossing?card.draw(card.time,1,flight,blend):card.draw(playing?snapped:card.time,opacity);
      if(flight||!path?.fade||j===(blend<.5?i:i+1)) get('.year').textContent=crossing?'':label;
    }
  }
  function resize(force=false){
    if(disposed||!pages.clientWidth||!pages.clientHeight) return;
    if(!force&&height===pages.clientHeight&&width===pages.clientWidth) return;
    const index=Math.max(0,current);
    const old=cards[index];
    width=pages.clientWidth;
    height=pages.clientHeight;
    stills=motion.matches;
    root.classList.toggle('stills',stills);
    for(const card of cards) card.intro.style.minHeight='';
    for(let i=0;i<cards.length;){
      let j=i+1;
      while(paths[j]?.travel||paths[j]?.fade) j++;
      const group=cards.slice(i,j);
      if(group.length>1){
        const depth=Math.max(...group.map(card=>card.intro.getBoundingClientRect().height));
        for(const card of group) card.intro.style.minHeight=depth+'px';
      }
      i=j;
    }
    for(const card of cards){
      card.section.inert=false;
      card.leaf.removeAttribute('style');
      card.size(height);
    }
    for(const card of cards){
      card.start=card.section.offsetTop;
      card.extra=Math.max(0,card.section.offsetHeight-height);
    }
    for(const [j,path] of paths.entries()){
      path.flight=null;
      if(stills||!path.fade||cards[j-1].extra>1||cards[j].extra>1) continue;
      const at=journey(cards[j-1].picture(cards[j-1].time),cards[j].picture(path.from));
      if(at) path.flight={at,id:'flight'+j};
    }
    pages.scrollTop=old.start+old.extra*fraction;
    render();
    root.dataset.ready='true';
  }
  let animation=0;
  function cancel(){
    cancelAnimationFrame(animation);
    animation=0;
    pages.style.scrollSnapType='';
  }
  function go(index){
    cancel();
    const target=clamp(index,0,last);
    const top=cards[target].start;
    if(stills||Math.abs(target-current)!==1||!paths[Math.max(target,current)].flight){
      pages.scrollTo({top,behavior:stills?'instant':'smooth'});
      return;
    }
    const start=performance.now();
    const origin=pages.scrollTop;
    pages.style.scrollSnapType='none';
    function advance(now){
      const t=clamp((now-start)/820);
      pages.scrollTop=origin+(top-origin)*t;
      if(t<1) animation=requestAnimationFrame(advance);
      else cancel();
    }
    animation=requestAnimationFrame(advance);
  }
  pages.onpointerdown=pages.onwheel=cancel;
  next.onclick=()=>go(current===last?0:current+1);
  back.onclick=()=>go(current-1);
  get('.data').onclick=()=>showData(dialog,charts[current]);
  function keyboard(e){
    if(dialog.open||e.altKey||e.metaKey||e.ctrlKey) return;
    const keys={ArrowRight:current+1,ArrowLeft:current-1,Home:0,End:last};
    if(e.key==='PageUp'||e.key==='PageDown'){
      const direction=e.key==='PageDown'?1:-1;
      const active=cards[current];
      const y=pages.scrollTop-active.start;
      e.preventDefault();
      if(direction>0?y<active.extra-1:y>1){
        const top=active.start+clamp(y+direction*height*.9,0,active.extra);
        pages.scrollTo({top,behavior:stills?'instant':'smooth'});
      }else go(current+direction);
      return;
    }
    if(!Object.hasOwn(keys,e.key)) return;
    e.preventDefault();
    go(keys[e.key]);
  }
  document.addEventListener('keydown',keyboard);
  pages.onscroll=()=>{
    if(!pending) pending=requestAnimationFrame(render);
  };
  const observer=new ResizeObserver(()=>resize());
  observer.observe(pages);
  const change=()=>resize(true);
  motion.addEventListener('change',change);
  resize();
  document.fonts.ready.then(change);
  return ()=>{
    disposed=true;
    cancel();
    cancelAnimationFrame(pending);
    observer.disconnect();
    motion.removeEventListener('change',change);
    document.removeEventListener('keydown',keyboard);
    pages.onscroll=null;
    delete root.dataset.ready;
    root.replaceChildren();
  };
}
