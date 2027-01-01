import {interpolation} from './format.js';
import {escapeHTML as esc} from '../data.js';
// Preserve opposed lengths to better than one thousandth of a pixel.
const round=value=>Math.round(value*1e5)/1e5;

export function vector(frame,fonts='',transparent=false){
  const {w,h,c,items}=frame;
  const defs=[];
  const shapes=items.map((item,i)=>{
    const {type,x,y,r,fill,stroke,size,opacity=1,role,record}=item;
    const pos='x="'+round(x)+'" y="'+round(y)+'"';
    let meta=role?' class="'+role+'"':'';
    if(record) meta+=' data-record="'+esc(JSON.stringify(record))+'"';
    if(opacity!==1||role==='column') meta+=' opacity="'+round(opacity)+'"';
    if(type==='dot') return `<circle${meta} cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${fill}"/>`;
    if(type==='rect') return `<rect${meta} ${pos} width="${round(item.width)}" height="${round(item.height)}" fill="${fill}"/>`;
    if(type==='region'){
      const d=item.rings.map(ring=>'M'+ring.map(([a,b])=>round(a)+','+round(b)).join('L')+'Z').join('');
      return `<path${meta} data-region="${esc(item.name)}" transform="translate(0 ${item.base*(1-item.grow)}) scale(1 ${item.grow})" fill-rule="evenodd" d="${d}" stroke="${stroke}" stroke-width="${size}" fill="${fill}"/>`;
    }
    if(type==='text'){
      const font=item.mono?'Geist Mono,monospace':'Host Grotesk,sans-serif';
      if(item.halo) meta+=` stroke="${c.page}" stroke-width="${item.halo}" paint-order="stroke" stroke-linejoin="round"`;
      const label=`<text${meta} ${pos} dominant-baseline="central" text-anchor="${item.align}" fill="${fill}" font-family="${font}" font-size="${size}" font-weight="${item.weight||500}">${esc(item.label)}</text>`;
      return item.href?`<a href="${esc(item.href)}">${label}</a>`:label;
    }
    let ink=fill||'none';
    if(item.fade){
      const [x,y,u,v]=item.fade;
      defs.push(`<linearGradient id="wash${i}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${u}" y2="${v}"><stop stop-color="${fill}"/><stop offset="1" stop-color="${fill}" stop-opacity="0"/></linearGradient>`);
      ink='url(#wash'+i+')';
    }
    const d=item.points.map((p,j)=>(!j?'M':p.length===6?'C':'L')+p.map(round).join(' ')).join('');
    return `<path${meta} d="${d}" stroke="${stroke||'none'}" stroke-width="${size}" fill="${ink}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(frame.title)}" font-family="Host Grotesk,sans-serif" stroke-linejoin="round"><desc>${esc([frame.plan?.project.options.description,frame.end&&!frame.state.still?interpolation:null].filter(Boolean).join(" "))}</desc><rect width="${w}" height="${h}" fill="${transparent?'transparent':c.page}"/><defs><style>${fonts}</style>${defs.join('')}</defs>${shapes.join('')}</svg>`;
}
