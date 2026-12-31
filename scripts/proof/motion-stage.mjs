import {build} from 'esbuild';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {examples} from './motion-examples.mjs';
import {fonts} from '../fonts.mjs';

export async function stage(browser,folder,projects=examples){
  const bundle=await build({entryPoints:['scripts/proof/motion-stage.js'],bundle:true,format:'iife',write:false});
  mkdirSync(folder,{recursive:true});
  const file=resolve(folder,'stage.html');
  writeFileSync(file,`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${fonts}${readFileSync('src/motion/style.css','utf8')}body{margin:0}canvas{display:block}</style><canvas></canvas><script>window.projects=${JSON.stringify(projects).replaceAll('<','\\u003c')};${bundle.outputFiles[0].text}</script>`);
  const page=await browser.newPage();
  await page.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await page.goto(pathToFileURL(file).href);
  await page.waitFor('window.ready');
  return page;
}
