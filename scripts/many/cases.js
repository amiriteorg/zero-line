import {parseTable} from '../../src/data.js';

// Each case has an independent seed so one number reproduces a failure.
export const kinds='lines area small bars vertical grouped stacked columns clusters arrows dots scatter map table'.split(' ');
export function sample(index){
  let seed=(0x514b1a7^Math.imul(index,0x9e3779b9))>>>0;
  function next(n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(seed*n/4294967296);
  }
  const pick=a=>a[next(a.length)];
  const name=()=>pick(['São Miguel','Århus','Málaga','Gießen','Île-de-France','York','Rochefort-sur-Loire','Oberweserdampfschifffahrtsgesellschaft']);
  const language=['en','da','de','fr','es'][index%5];
  const numbers=language==='en'?'en':language==='fr'?'space':'da';
  const unit=pick(['',' %',' g',' m',' USD','€']);
  const scale=pick([1,.01,1e-10,1e10]);
  const count=3+next(9),fields=2+next(3);
  const mode=next(3);
  const start=Date.UTC(2001,3,7)+next(3000)*86400000;
  const labels=Array.from({length:count},(_,i)=>{
    if(mode===0) return name()+' '+(i+1);
    if(mode===1) return new Date(start+i*2592000000).toISOString().slice(0,10);
    return String(2000+i);
  });
  const headers=['Name',...Array.from({length:fields},(_,i)=>name()+' '+(i+1))];
  const rows=labels.map((label,j)=>[label,...headers.slice(1).map((_,i)=>{
    if(j&&next(6)===0) return '';
    const n=next(1700)-(i===2?0:700);
    return (+(n*scale).toPrecision(6))+unit;
  })]);
  const original=[headers,...rows].map(r=>r.join('\t')).join('\n');
  const table=parseTable(original);
  if(table.errors.length||table.rows.length!==count) throw Error(original);
  const options={kind:'lines',language,numbers,percent:unit===' %'};
  return {format:'zero-line',version:1,options,original,corrections:[],table,
    title:name()+' · '+name(),subtitle:'Test '+index,source:'Example'};
}

// Adjoining districts, one for each generated name, including dates.
export function districts(rows){
  return rows.map(([name],i)=>{
    const x=(i%4)*4,y=Math.floor(i/4)*4;
    return {properties:{name:String(name)},geometry:{type:'Polygon',coordinates:[
      [[x,y],[x+4,y],[x+4,y+4],[x,y+4],[x,y]]
    ]}};
  });
}
