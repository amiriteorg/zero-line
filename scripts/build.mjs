import {portable} from './portable.mjs';
import {atlas} from './atlas.mjs';
import {collection} from './collection.mjs';
import {fonts} from './fonts.mjs';
import { build } from 'esbuild';
import { copyFile, readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
const examples = Object.fromEntries(await Promise.all((await readdir('examples')).filter(f=>f.endsWith('.csv')).map(async f=>[f,await readFile('examples/'+f,'utf8')])));
const borders=async scale=>JSON.parse(await readFile('maps/countries-'+scale+'m.geojson','utf8')).features;
const europe=(await borders(50)).filter(f=>f.properties.CONTINENT==='Europe'||['CYP','TUR'].includes(f.properties.ADM0_A3));
const world=await borders(110);
const reader=await build({entryPoints:['src/reader.js'],bundle:true,write:false,format:'iife',minify:true,target:'es2022'});
const script=reader.outputFiles[0].text;
const style=await readFile('src/style.css','utf8');
const article=await readFile('src/article.css','utf8');
const readerCSS=article+style.slice(style.indexOf('.reader{'));
const motionReader=await build({entryPoints:['src/motion/reader.js'],bundle:true,write:false,format:'iife',minify:true,target:'es2022'});
const motionStyle=await readFile('src/motion/style.css','utf8');
const storyReader=await build({entryPoints:['src/story/page.js'],bundle:true,write:false,format:'iife',minify:true,target:'es2022'});
const storyStyle=await readFile('src/story/story.css','utf8');
const motion={
  STORY_CSS:JSON.stringify(storyStyle),
  STORY_READER:JSON.stringify(portable(storyReader)),
  MOTION_FONTS:JSON.stringify(fonts),
  MOTION_CSS:JSON.stringify(article+motionStyle),
  MOTION_READER:JSON.stringify(portable(motionReader))
};
const result = await build({entryPoints:['src/app.js'],bundle:true,write:false,format:'iife',minify:true,target:'es2022',define:{...motion,GALLERY:JSON.stringify(collection),READER:JSON.stringify(script),READER_CSS:JSON.stringify(readerCSS),BORDERS:JSON.stringify({europe,world,fine:atlas()}),EXAMPLES:JSON.stringify(examples)}});
const css=style+article+motionStyle+storyStyle+fonts+await readFile('src/studio.css','utf8');
const body = await readFile('src/shell.html','utf8');
await mkdir('dist',{recursive:true});
await writeFile('dist/index.html', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; font-src data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'"><title>Zero Line — make your numbers clear</title><style>'+css+'</style></head><body>'+body+'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script></body></html>');
await copyFile('examples/atlas.html','dist/atlas.html');
await copyFile('examples/gallery.html','dist/gallery.html');
console.log('Built dist/index.html. All assets are inside the file.');
