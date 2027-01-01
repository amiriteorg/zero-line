import {gzipSync} from 'node:zlib';

// Only the locally built program goes through this step. User input stays
// in the adjacent inert JSON script. No eval or remote script is needed.
export function portable(bundle){
  const packed=gzipSync(bundle.outputFiles[0].contents,{level:9}).toString('base64');
  return `(async original=>{
    const bytes=Uint8Array.from(atob("${packed}"),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const script=document.createElement('script');
    script.textContent=await new Response(stream).text();
    original.replaceWith(script);
  })(document.currentScript)`;
}
