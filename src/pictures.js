import {documentPDF,fontBytes} from './pdf.js';

function fit(width,height,w,h){
  const scale=Math.min(width/w,height/h);
  return {scale,dx:(width-scale*w)/2,dy:(height-scale*h)/2};
}

export async function png(svg,resolution,clear,dark,background){
  const canvas=document.createElement('canvas');
  canvas.width=1200*resolution;
  canvas.height=675*resolution;
  const context=canvas.getContext('2d');
  if(!clear){
    context.fillStyle=background||(dark?'#171b21':'#fff');
    context.fillRect(0,0,canvas.width,canvas.height);
  }
  const image=new Image();
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await image.decode();
  const {dx,dy,scale}=fit(canvas.width,canvas.height,image.width,image.height);
  context.drawImage(image,dx,dy,image.width*scale,image.height*scale);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if(blob) resolve(blob);
    else reject(Error('The canvas could not be encoded.'));
  },'image/png'));
}

const decimal=v=>Number(v.toFixed(5));
function rgb(hex){
  if(!/^#[\da-f]{6}$/i.test(hex)) return '0.5 0.5 0.5';
  return hex.slice(1).match(/../g).map(s=>decimal(parseInt(s,16)/255)).join(' ');
}

// Walk the same SVG nodes as the preview. PDF coordinates start at bottom left.
export function pdf(markup,matchFrame=false){
  const svg=new DOMParser().parseFromString(markup,'image/svg+xml').documentElement;
  const w=180*72/25.4;
  const h=matchFrame?w*svg.getAttribute('height')/svg.getAttribute('width'):100*72/25.4;
  const {dx,dy,scale}=fit(w,h,+svg.getAttribute('width'),+svg.getAttribute('height'));
  const serif=svg.getAttribute('font-family').startsWith('Times');
  const commands=[];
  const fades=new Map([...svg.querySelectorAll('linearGradient')].map(g=>['url(#'+g.id+')',g.firstElementChild.getAttribute('stop-color')]));
  const emit=s=>commands.push(s);
  const position=(x,y)=>decimal(dx+x*scale)+' '+decimal(h-dy-y*scale);
  const canvas=document.createElement('canvas').getContext('2d');
  const bg=svg.querySelector(':scope > rect')?.getAttribute('fill')||'#ffffff';
  emit(rgb(bg)+' rg');
  emit('0 0 '+decimal(w)+' '+decimal(h)+' re f');
  for(const node of svg.children){
    const attr=k=>node.getAttribute(k);
    const fill=fades.get(attr('fill'))||attr('fill');
    const stroke=attr('stroke')==='none'?null:attr('stroke');
    if(fill==='transparent'||['defs','clipPath'].includes(node.localName)) continue;
    const x=+attr('x'),y=+attr('y');
    emit('q');
    if(fill) emit(rgb(fill)+' rg');
    if(stroke) emit(rgb(stroke)+' RG');
    if(attr('opacity')) emit('/Opacity'+Math.round(100*+attr('opacity'))+' gs');
    emit(decimal(scale*(+attr('stroke-width')||1))+' w');
    if(attr('stroke-dasharray')) emit('['+attr('stroke-dasharray').split(' ').map(v=>decimal(scale*v)).join(' ')+'] 0 d');
    if(node.localName==='text'){
      const size=+attr('font-size');
      const bold=attr('font-weight')==='bold'||+attr('font-weight')>=580;
      canvas.font=(bold?'bold ':'')+size+(serif?'px Times New Roman':'px Arial');
      const advance=canvas.measureText(node.textContent).width;
      const align={end:1,middle:.5,start:0}[attr('text-anchor')]||0;
      const start=position(x-align*advance,y+(attr('dominant-baseline')==='central'?size*.34:0));
      const face=bold?'Bold':'Regular';
      const font=points=>'/'+face+' '+decimal(points*scale*size)+' Tf';
      const glyphs=node.textContent.split(/(₂)/).filter(Boolean).map(run=>{
        const words='('+fontBytes(run)+') Tj';
        if(run!=='₂') return words;
        return font(.7)+' '+decimal(-.18*scale*size)+' Ts '+words+' 0 Ts '+font(1);
      }).join(' ');
      const line=font(1)+' '+start+' Td '+glyphs;
      if(stroke) emit('q 1 j BT 1 Tr '+line+' ET Q');
      emit('BT '+line+' ET');
    }else if(node.localName==='path'){
      // The scene writer emits absolute M, L, C and Z commands only.
      for(const [,op,args] of attr('d').matchAll(/([MLCZ])([^MLCZ]*)/g)){
        if(op==='Z'){
          emit('h');
          continue;
        }
        const values=args.trim().split(/[ ,]+/).map(Number);
        const pairs=[];
        for(let i=0;i<values.length;i+=2) pairs.push(position(values[i],values[i+1]));
        emit(pairs.join(' ')+' '+op.toLowerCase());
      }
      emit(!fill||fill==='none'?'S':stroke?'B*':'f*');
    }else if(node.localName==='g'){
      const clip=svg.querySelector('clipPath rect');
      emit(position(+clip.getAttribute('x'),+clip.getAttribute('y'))+' '+decimal(+clip.getAttribute('width')*scale)+' '+decimal(-clip.getAttribute('height')*scale)+' re W n');
      for(const path of node.children){
        emit(rgb(path.getAttribute('fill'))+' rg');
        emit(rgb(bg)+' RG');
        emit(decimal(scale*.65)+' w');
        for(const polygon of path.getAttribute('d').split('M').slice(1)){
          const coords=polygon.slice(0,-1).split('L').map(v=>v.split(','));
          coords.forEach((v,i)=>emit(position(...v)+(i?' l':' m')));
          emit('h');
        }
        emit('B*');
      }
    }else{
      let coords=[];
      if(node.localName==='line'){
        coords=[[+attr('x1'),+attr('y1')],[+attr('x2'),+attr('y2')]];
      }else if(node.localName==='rect'){
        const right=x+ +attr('width'),bottom=y+ +attr('height');
        coords=[[x,y],[right,y],[right,bottom],[x,bottom]];
      }else if(node.localName==='circle'){
        coords=Array.from({length:48},(_,i)=>{
          const a=Math.PI*i/24;
          return [+attr('cx')+Math.cos(a)*attr('r'),+attr('cy')+Math.sin(a)*attr('r')];
        });
      }else if(attr('points')){
        coords=attr('points').split(' ').map(pair=>pair.split(',').map(Number));
      }
      coords.forEach((v,i)=>emit(position(...v)+(i?' l':' m')));
      if(fill&&fill!=='none'){
        emit('h');
        emit(stroke?'B':'f');
      }else emit('S');
    }
    emit('Q');
  }
  return documentPDF(commands.join('\n'),decimal(w),decimal(h),serif);
}
