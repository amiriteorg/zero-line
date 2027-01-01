import {portable} from './portable.mjs';
import {atlas} from './atlas.mjs';
import {exhibits} from './exhibits.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {build} from 'esbuild';
import {fonts} from './fonts.mjs';
import {collection} from './collection.mjs';
import {gallerySteps} from '../src/gallery/project.js';
import {prepare,frame} from '../src/motion/frame.js';
import {vector} from '../src/motion/svg.js';
import {palette} from '../src/motion/scene.js';
import {escapeHTML as esc} from '../src/data.js';
import {journey} from '../src/story/travel.js';

const world=JSON.parse(readFileSync('maps/countries-110m.geojson')).features;
const names={rank:'Rank over time',bars:'Bars',lines:'Lines',pyramid:'Population pyramid',places:'Map of places',
  zero:'Dot plot',dots:'Paired distributions',climb:'Climb',waterfall:'Waterfall',arrows:'Arrows',scatter:'Scatter plot',distribution:'Distribution',stream:'Stream'};
const seen=new Set();
function still(scene,id){
  let svg=vector(scene).replaceAll('wash',id+'-wash');
  for(const [key,value] of Object.entries(palette(false))){
    if(['page','ink','quiet','hair','blue','Solar'].includes(key)) svg=svg.replaceAll(value,'var(--'+key.toLowerCase()+')');
  }
  // At the 320 px fallback size, tenths of a pixel are sufficient for paths.
  return svg.replace(/ d="[^"]+"/g,d=>d.replace(/-?\d+\.\d+/g,n=>String(Math.round(n*10)/10)));
}

function section(entry,i){
  const story=entry.steps.length===2;
  const types=entry.steps.map(step=>names[step.kind]);
  const number=String(i+7).padStart(2,'0')+' / 15';
  const label='<span class="number">'+number+'</span>'+esc(entry.topic);
  const pictures=[];
  const projects=gallerySteps(entry,false);
  const fallback=entry.steps.map((step,j)=>{
    assert.ok(!seen.has(step.kind),step.kind);
    seen.add(step.kind);
    const p=projects[j];
    assert.deepEqual(p.table.errors,[]);
    if(step.kind==='places') p.features=world;
    const plan=prepare(p);
    const scene=frame(plan,320,430,{dense:true,story:true,night:false,still:true});
    pictures.push(scene);
    return `<article class="static"><div class="heading">${label} · ${types[j]}</div>
<h2>${esc(step.title)}</h2><p class="subtitle">${esc(step.subtitle)}</p>
${still(scene,entry.id+j)}<small>${esc(entry.source)}</small>
<a class="use" href="index.html#example=${entry.id},${j},paper">Use this chart ↗</a></article>`;
  }).join('');
  if(story) assert.ok(journey(...pictures),entry.id);
  return `<section class="${story?'story':'single'}" id="${entry.id}" data-names="${types.join('|')}">
<div class="stage">
<div class="words"><div class="heading">${label}<span class="kind"></span></div><h2></h2><p class="subtitle"></p></div>
<div class="visual"><div class="plot"><canvas role="img" aria-label="${esc(entry.topic)}"></canvas></div>
<div class="transport"><button class="play"></button><input type="range" min="0" max="1000" aria-label="${story?'Story progress':'Playback position'}"><output></output></div></div>
<div class="bottom"><small>${esc(entry.source)}</small><a class="use">Use this chart ↗</a></div>
</div>${fallback}</section>`;
}
const code=await build({entryPoints:['src/gallery/page.js'],target:'es2022',bundle:true,format:'iife',minify:true,write:false,
  define:{COLLECTION:JSON.stringify(collection),WORLD:JSON.stringify(world),EARTH:JSON.stringify({fine:atlas(),coarse:world})}});
const css=readFileSync('src/gallery/page.css','utf8')+readFileSync('src/gallery/atlas.css','utf8');
const sections=collection.map(section);
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>Gallery · Zero Line</title><style>${fonts}\n${css}</style></head>
<body><nav><div class="brand">Zero Line</div><button id="theme">Night</button><a id="editor" href="index.html">Open editor ↗</a></nav>
<main>${exhibits()}
${sections.join('\n')}</main>
<script>${portable(code)}</script></body></html>`;
const bytes=Buffer.byteLength(html);
console.log('15 exhibits in one file, '+bytes+' bytes');
assert.ok(bytes<2000000,bytes);
writeFileSync('examples/gallery.html',html);
