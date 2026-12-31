import {readFileSync} from 'node:fs';

const read=name=>readFileSync('fonts/'+name+'.woff2').toString('base64');
export const fonts=['Host Grotesk','Geist Mono'].map(name=>{
  const data=read(name.toLowerCase().replace(' ','-'));
  return `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${data}) format("woff2");font-weight:300 800;ascent-override:86%;descent-override:24%;line-gap-override:0%;font-display:swap}`;
}).join('\n');
