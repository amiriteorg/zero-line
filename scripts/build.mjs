import { build } from 'esbuild';
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises';
const examples = Object.fromEntries(await Promise.all((await readdir('examples')).filter(f=>f.endsWith('.csv')).map(async f=>[f,await readFile('examples/'+f,'utf8')])));
const result = await build({entryPoints:['src/app.js'],bundle:true,write:false,format:'iife',minify:true,target:'es2022',define:{EXAMPLES:JSON.stringify(examples)}});
const css = await readFile('src/style.css','utf8');
const body = await readFile('src/shell.html','utf8');
await mkdir('dist',{recursive:true});
await writeFile('dist/index.html', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; font-src data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'"><title>Zero Line — make your numbers clear</title><style>'+css+'</style></head><body>'+body+'<script>'+result.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script></body></html>');
console.log('Built dist/index.html. All assets are inside the file.');
