import {csv,tags,near} from './tools.mjs';

// The tests read the CSVs independently of the editor. Geometry comes from
// the SVG, including the end coordinates of each Bezier curve.
const countries=csv('all-countries');
const amounts=csv('denmark-by-source');
const mix=csv('mix-2025');
const sum=row=>row.reduce((t,v)=>t+Number(v),0);
const total=row=>sum(row.slice(1));
const sourceOrder=[6,5,7,2,4,3,1,0];
const endpoint=path=>+path.d.split(' ').at(-1);
const record=node=>JSON.parse(node['data-record'].replaceAll('&quot;','"'));
const dataAt=(row,year)=>row[4+year];

export function quantities(svg,index,j){
  const paths=tags(svg,'path');
  if(index===0){
    const ridges=tags(svg,'path','ridge');
    const seen=new Set();
    const ticks=tags(svg,'text','axis');
    const floor=+ticks.find(t=>t.text==='0%')?.y;
    const top=+ticks.find(t=>t.text==='80%')?.y;
    if(!(floor>top)||!paths.some(t=>+t['stroke-width']===1.15&&endpoint(t)===floor)) return false;
    const scale=(floor-top)/80;
    for(const ridge of ridges){
      const [i]=record(ridge);
      const points=ridge.d.split(/[MC]/).slice(1);
      const values=countries[i].slice(4,5+j);
      if(!values.at(-1)) continue;
      if(points.length!==values.filter(s=>s!=='').length) continue;
      const drawn=points.map(point=>(floor-Number(point.split(' ').at(-1)))/scale);
      if(!values.filter(v=>v!=='').every((v,k)=>near(drawn[k],+v,.001))) return false;
      seen.add(i);
    }
    return seen.size===countries.filter(r=>dataAt(r,j)!=='').length;
  }
  if(index===1){
    const lines=paths.filter(t=>/^M[\d.]+ [\d.]+L/.test(t.d)&&['#26262b','#dedbd3'].includes(t.stroke));
    // A guide is interrupted only where a label crosses it. Reassemble
    // the five verticals and reject stray, slanted or repeated segments.
    const labels=tags(svg,'text');
    const ends=new Map();
    for(const line of lines){
      const [a,y,b,z]=line.d.match(/[\d.]+/g).map(Number);
      if(a!==b||z<=y) return false;
      if(ends.has(a)){
        const start=ends.get(a);
        if(y<=start||!labels.some(t=>+t.y>start&&+t.y<y)) return false;
      }
      ends.set(a,z);
    }
    const x=[...ends.keys()];
    if(!x.every((v,k)=>near(v,x[0]+k*(x[4]-x[0])/4,.001))) return false;
    const dots=tags(svg,'circle','country');
    return x.length===5&&dots.length===countries.filter(r=>dataAt(r,j)!=='').length&&dots.every(dot=>{
      const i=record(dot)[0];
      return near((+dot.cx-x[0])*80/(x.at(-1)-x[0]),+dataAt(countries[i],j),.001);
    });
  }
  if(index===2){
    const edges=tags(svg,'path','boundary');
    const now=paths.find(p=>p.stroke==='#94949c'||p.stroke==='#636369');
    const peak=Math.max(...amounts.map(total));
    const height=endpoint(now)-Number(now.d.split(' ')[1].split('L')[0]);
    return edges.length===16&&sourceOrder.every(i=>{
      const [low,high]=edges.filter(e=>record(e)[0]===i);
      return near((endpoint(low)-endpoint(high))*peak/height,+amounts[j][i+1],.001);
    });
  }
  if(index===3){
    const lights=tags(svg,'circle','light');
    const w=+tags(svg,'svg')[0].width;
    const play=tags(svg,'circle').find(d=>+d.r===17);
    const left=+play.cx-17;
    const counts=Array(8).fill(0);
    for(const dot of lights){
      const group=Math.floor((+dot.cx-left)*8/(w-2*left));
      counts[sourceOrder[group]]++;
    }
    const row=amounts[j];
    return lights.length===1000&&counts.every((count,i)=>Math.abs(+row[i+1]/total(row)*1000-count)<1);
  }
  const ribbons=tags(svg,'path','ribbon');
  const dest=tags(svg,'rect','to');
  if(dest.length!==mix.length||ribbons.length!==mix.flatMap(r=>r.slice(1)).filter(v=>+v>0).length) return false;
  const scale=rects=>rects.reduce((t,d)=>t+Number(d.height),0)/mix.map(total).reduce((a,b)=>a+b);
  const a=scale(tags(svg,'rect','from')),b=scale(dest);
  return near(a,b,.0001)&&ribbons.every(node=>{
    const [from,to]=record(node);
    const [start,,end]=node.d.split(/[MCL]/).slice(1);
    const y=+start.split(' ')[1];
    const y2=+node.d.split(' ').at(-1);
    const right=+node.d.split('C')[1].split('L')[0].split(' ').at(-1);
    const right2=+end.split(' ')[1];
    const expected=+mix[to][from+1];
    return near((y2-y)/a,expected,.004)&&near((right2-right)/b,expected,.004);
  });
}
