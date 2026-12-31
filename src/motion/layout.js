import {clamp,mix} from './data.js';
import {scene,width,wrap,fraction} from './scene.js';

export function dimensions(w){
  return w<560?Math.round(Math.max(680,Math.min(844,w*2.165))):Math.round(Math.max(600,w*.625));
}

export function header(plan,w,h,state){
  const {data,project}=plan;
  const f=scene(w,h,state.night!==false);
  const {c,text}=f;
  const phone=w<620;
  const pad=phone?20:Math.round(Math.min(w*.041,66));
  const titleSize=phone?27:clamp(Math.round(w*.034),30,51);
  const end=data.years.length-1;
  const time=clamp(state.time??end,0,end);
  const grow=state.grow??1;
  const index=Math.floor(time);
  const between=!Number.isInteger(time);
  const when=between?data.years[index]+'–'+data.years[index+1]:data.years[index];
  const title=project.title||data.kind;
  let y=phone?24:Math.round(h*.052);
  const room=w-2*pad;
  for(const s of wrap(title,phone?room:Math.min(room*.74,760),titleSize)){
    text(s,pad,y+titleSize*.5,titleSize,c.ink,'start',{weight:590,role:'title'});
    y+=Math.ceil(titleSize*1.08);
  }
  y+=10;
  const size=phone?14:16;
  const notes=[project.subtitle];
  if(data.kind==='lights') notes.push('Each light is 0.1%. Moving lights show net change.');
  for(const s of wrap(notes.filter(Boolean).join(' '),phone?room:Math.min(room*.72,710),size)){
    text(s,pad,y+size*.5,size,c.quiet,'start',{weight:440});
    y+=size+5;
  }
  const format=(v,unit=data.unit,precision=2)=>{
    if(!Number.isFinite(v)) return '—';
    const number=Number(v.toFixed(precision));
    let s=Math.abs(v)>=1e8?v.toExponential(2):String(number);
    if(v!==0&&!number) s=(v>0?'<':'>-')+(10**-precision).toFixed(precision);
    if(project.options.numbers&&project.options.numbers!=='en') s=s.replace('.',',');
    return /^[$£€¥₹]$/.test(unit)?unit+s:s+(unit?' '+unit:'');
  };
  if(!phone&&when){
    const size=between?Math.min(33,w*.024):Math.min(68,w*.051);
    text(when,w-pad,h*.052+titleSize*.6,size,c.ink,'end',{mono:true,weight:400,role:'year'});
    if(between) text('Interpolated',w-pad,h*.052+titleSize*.6+size*.55+16,13,c.quiet,'end');
  }
  const source=[project.footnote,project.source?'Source: '+project.source:''].filter(Boolean).join('   ·   ');
  const credit=wrap(source,room,12);
  const footer=h-18-(credit.length-1)*16;
  credit.forEach((s,i)=>text(s,pad,footer+16*i,12,c.quiet));
  const rail=(credit.length?footer-40:h-32);
  const bottom=rail-(data.kind==='lights'?94:65);
  return Object.assign(f,{title,plan,data,phone,pad,left:pad,right:w-pad,top:y+(phone?28:40),
    bottom,rail,time,end,grow,between,when,state,format,focus:state.focus??plan.focus});
}

export function timeline(f){
  const {c,text,dot,line,pad,w,rail,time,end,phone,between,when,state}=f;
  line(pad,f.bottom,w-pad,f.bottom,c.ink,1.15);
  const playing=state.playing;
  const x=pad+17;
  dot(x,rail,17,c.ink);
  if(playing){
    for(const dx of [-5,2]) f.rect(x+dx,rail-6,3,12,c.page);
  }else f.shape([[x-4,rail-7],[x+7,rail],[x-4,rail+7]],null,0,1,c.page);
  f.control('play',pad-5,rail-22,44,44,playing?'Pause':'Play');
  if(!end){
    text('Follow the flows',x+32,rail,13,c.quiet);
    return;
  }
  const a=x+38,b=w-pad-(phone?96:8);
  const thumb=mix(a,b,fraction(time,end+1));
  line(a,rail,b,rail,c.quiet,1);
  line(a,rail,thumb,rail,c.ink,2);
  for(let i=0;i<=end;i++){
    const cx=mix(a,b,i/end);
    if(b-a>end*8) dot(cx,rail,1.6,cx<thumb?c.ink:c.quiet);
  }
  dot(thumb,rail,7.5,c.ink);
  f.control('year',a-8,rail-22,b-a+16,44,'Year');
  if(phone){
    text(when,w-pad,rail,between?12:15,c.ink,'end',{mono:true,role:'year'});
    if(between) text('Interpolated',w-pad,rail-17,11,c.quiet,'end');
  }
}

export function callout(f,x,y,name,value,top=f.top){
  const {c,phone,pad,w}=f;
  const size=phone?15:18;
  const number=f.format(value);
  const lines=wrap(name,Math.min(w-2*pad-22,220),size);
  const box=Math.max(width(number,14,true),...lines.map(s=>width(s,size)))+20;
  const height=lines.length*(size+3)+30;
  const left=clamp(x+box+12<f.right?x+12:x-box-12,pad,f.right-box);
  const start=clamp(y-height+6,top-12,f.bottom-height-4);
  f.rect(left,start,box,height,c.page);
  lines.forEach((s,i)=>f.text(s,left+10,start+size*.5+5+i*(size+3),size,c.ink,'start',{weight:600}));
  f.text(number,left+10,start+height-13,14,c.blue,'start',{mono:true,role:'value'});
}

export function ticks(f,values,position,label){
  const {c,text,bottom,phone}=f;
  const last=values.length-1;
  const step=Math.ceil(last/(phone?3:6));
  let right=-Infinity;
  for(let i=0;i<=last;i++){
    if(i!==last&&(i%step||last-i<step*.68)) continue;
    const s=label(values[i]);
    const half=width(s,12,true)*.5;
    const x=clamp(position(i),f.pad+half,f.w-f.pad-half);
    if(x-half<right+5) continue;
    text(s,x,bottom+20,12,c.quiet,'middle',{mono:true,role:'tick'});
    right=x+half;
  }
}
