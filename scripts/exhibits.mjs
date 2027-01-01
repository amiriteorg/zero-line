import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {more} from '../src/gallery/more.js';
import {escapeHTML as esc} from '../src/data.js';

// Adjacent fixes usually differ by less than 12.8 degrees. Reserve -128
// for larger signed jumps. The editable CSV is recovered without rounding.
function tracks(csv){
  const bytes=[];
  const word=n=>bytes.push(n>>8,n&255);
  function delta(n){
    if(Math.abs(n)<128) bytes.push(n);
    else{
      bytes.push(-128);
      word(n);
    }
  }
  for(const row of csv.trim().split('\n').slice(1)){
    const [id,year,peak,path]=row.split(',');
    const fixes=path.split(' ');
    bytes.push(...Buffer.from(id));
    word(+year);
    bytes.push(+peak);
    word(fixes.length);
    let x=0,y=0;
    for(const fix of fixes){
      const [a,b,v]=fix.split('/').map(Number);
      delta(a-x);
      delta(b-y);
      bytes.push(v);
      x=a;
      y=b;
    }
  }
  return Buffer.from(bytes);
}

export function exhibits(){
  const topics=['Tropical storms','Income and health','Arctic sea ice','Occupied seats','Electricity flows','Atmospheric carbon dioxide'];
  return Object.entries(more).map(([key,e],i)=>{
    const csv=readFileSync('examples/seven/'+key+'.csv','utf8');
    const data=gzipSync(key==='storms'?tracks(csv):csv,{level:9}).toString('base64');
    const id=key==='power'?'imports':key;
    return `<section class="atlas" id="${id}" data-key="${key}">
<div class="words"><div class="meta">0${i+1} / 15 &nbsp; ${topics[i]}</div>
<h2>${esc(e.title)}</h2><p>${esc(e.subtitle)}</p></div>
<div class="plot"><canvas aria-label="${esc(e.title+'. '+e.subtitle)}" role="img"></canvas></div>
<div class="play"><button>Replay</button><input type="range" min="0" max="1000" value="1000" aria-label="Playback position"><output></output></div>
<footer><span>${esc(e.source)}</span><a class="use">Use this chart ↗</a></footer>
<script type="application/octet-stream">${data}</script></section>`;
  }).join('\n');
}
