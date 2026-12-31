import {writeFileSync,existsSync} from 'node:fs';
import {editions} from './editions.mjs';
import {types} from '../../src/motion/series.js';

const folder='out/editions-'+(process.env.ZERO_LINE_BROWSER||'chrome');
const links=[];
const entries=editions.map(({options:{kind}},index)=>{
  const name=types[kind]||kind[0].toUpperCase()+kind.slice(1);
  links.push('<a href="#'+kind+'">'+name+'</a>');
  const figures=[];
  for(const w of [1280,390]) for(const theme of ['night','paper']){
    const label=name+' · '+w+' · '+theme;
    const file=kind+'-'+w+'-'+theme;
    for(const suffix of ['','-moving']){
      if(!existsSync(folder+'/'+file+suffix+'.png')) throw Error('Missing '+label+suffix);
    }
    const play='stage.html?chart='+index+'&amp;width='+w+'&amp;theme='+theme;
    figures.push('<figure><a href="'+file+'.png"><img loading="lazy" alt="'+label+'" src="'+file+'.png"></a><figcaption>'+label+
      ' · <a href="'+play+'">Open chart</a> · <a href="'+file+'-moving.png">During playback</a></figcaption></figure>');
  }
  return '<section id="'+kind+'"><h2>'+name+' <a href="#top">↑</a></h2>'+figures.join('')+'</section>';
});
const film=existsSync(folder+'/editor.mp4')&&existsSync(folder+'/exported.html')?
  '<p><a href="editor.mp4">Watch the editor</a> · <a href="exported.html">Open the exported chart</a> · <a href="exported.pdf">Read the PDF</a></p>':'';
writeFileSync(folder+'/index.html',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Zero Line · Chart studies</title><style>
body{background:#1b1b1e;color:#f1f0ec;font:15px/1.5 system-ui;margin:auto;max-width:1800px;padding:3vw}
h1,h2{letter-spacing:-.04em}h2{grid-column:1/-1;margin:0}nav{display:flex;flex-wrap:wrap;gap:12px 20px}
a{color:#aac9ff;text-underline-offset:4px}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;border-top:1px solid #444;margin-top:3em;padding-top:1em}
figure{margin:0}img{display:block;width:100%;margin:0 auto 10px}figure:nth-of-type(n+3){max-width:390px;justify-self:center}
@media(max-width:720px){section{display:block}figure{margin-top:24px}}
</style><h1 id="top">Zero Line · Chart studies</h1><p>19 charts · Night and Paper · Choose a picture to see it at full size.</p>
${film}<nav>${links.join('')}</nav>${entries.join('')}`);
console.log(entries.length+' kinds indexed');
