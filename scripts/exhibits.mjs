import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';
import {more} from '../src/gallery/more.js';
import {fonts} from './fonts.mjs';
import {atlas} from './atlas.mjs';
import {escapeHTML as esc} from '../src/data.js';

export async function exhibits(){
  const coarse=JSON.parse(readFileSync('maps/countries-110m.geojson')).features;
  const code=await build({entryPoints:['src/gallery/atlas.js'],target:'es2022',bundle:true,format:'iife',minify:true,write:false,
    define:{EARTH:JSON.stringify({coarse,fine:atlas()})}});
  const css=readFileSync('src/gallery/atlas.css','utf8');
  const sections=Object.entries(more).map(([id,e],i)=>{
    const data=gzipSync(readFileSync('examples/seven/'+id+'.csv'),{level:9}).toString('base64');
    const topic=['Tropical storms','Income and health','Arctic sea ice','Occupied seats','Electricity flows','The summer solstice'][i];
    return `<section id="${id}">
<div class="words"><div class="meta">${i+10} / 15 &nbsp; ${topic}</div>
<h2>${esc(e.title)}</h2><p>${esc(e.subtitle)}</p></div>
<div class="plot"><canvas aria-label="${esc(e.title+'. '+e.subtitle)}" role="img"></canvas></div>
<div class="play"><button>Replay</button><input type="range" min="0" max="1000" value="1000" aria-label="Playback position"><output></output></div>
<footer><span>${esc(e.source)}</span><a class="use">Use this chart ↗</a></footer>
<script type="application/octet-stream">${data}</script></section>`;
  });
  const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>Gallery · Earth and time · Zero Line</title><style>${fonts}\n${css}</style></head>
<body><nav><a class="brand" href="gallery.html">Zero Line</a><a href="gallery.html">← 1–9</a><button id="theme">Night</button><a id="editor" href="index.html">Open editor ↗</a></nav>
<main>${sections.join('\n')}</main>
<script>${code.outputFiles[0].text.replaceAll('</script','<\\/script')}</script></body></html>`;
  writeFileSync('examples/atlas.html',html);
  return Buffer.byteLength(html);
}
