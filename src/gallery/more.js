import {parseTable} from '../data.js';

export const more={
  storms:{
    title:'Storms leave a quiet belt at the equator',
    subtitle:'Tropical storms since 1980. Each thread follows a storm. Wind speeds in knots, from blue to orange.',
    source:'NOAA NCEI · IBTrACS v04r01 and Natural Earth · public domain',
    options:{kind:'globe',centre:'155, 9',mapNames:false}
  },
  income:{
    title:'The sharpest jump in life expectancy',
    subtitle:'Central African Republic, from 18.82 years in 2022 to 57.41 in 2023. A change in the published estimates. The cause is unclear.',
    source:'World Bank · WDI · CC BY 4.0 · 16 Dec 2026',
    options:{kind:'scatter',highlight:'Central African Republic',labelNames:'Central African Republic',logIncome:true,markYears:[2022,2023],decimals:2}
  },
  ice:{
    title:'The smallest summer ice cover came in 2012',
    subtitle:'Arctic sea ice, in million km². One turn per year since 1988. The dot marks the September low.',
    source:'Fetterer et al. · NSIDC Sea Ice Index v4 · citation required · doi:10.7265/a98x-0f50',
    options:{kind:'cycle',highlight:'2012',decimals:2}
  },
  seats:{
    title:'No group comes close to a majority',
    subtitle:'European Parliament members by group, in table order. Each dot is an occupied seat.',
    source:'© European Union 2027 · European Parliament · reuse with credit · www.europarl.europa.eu/meps/en/search/table',
    options:{kind:'seats'}
  },
  power:{
    title:'Italy gets most of its imported electricity from two neighbours',
    subtitle:'France and Switzerland supplied 78% in 2024. The arrows connect capitals, with widths based on gigawatt-hours.',
    source:'Eurostat · nrg_ti_eh · © EU 2026 · CC BY 4.0 · Natural Earth public domain',
    options:{kind:'locator',centre:'13,42',fitRoutes:true,zoom:12,decimals:0}
  },
  daylight:{
    title:'20.47 hours',
    subtitle:'A June day in Reykjavik. Estimated daylight through the year, excluding twilight and refraction.',
    source:'Zero Line · geometric model · CC0 · Natural Earth latitude, public domain',
    options:{kind:'lines',thin:true,decimals:2}
  }
};
export function moreProject(key,text,night){
  if(!Object.hasOwn(more,key)) throw Error('Unknown example.');
  const {title,subtitle,source,options}=more[key];
  return {format:'zero-line',version:1,original:text,table:parseTable(text),corrections:[],title,subtitle,source,
    options:{...options,live:true,night,description:subtitle}};
}

export async function expand(encoded){
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const reader=stream.getReader();
  const decoder=new TextDecoder();
  let length=0,text='';
  while(true){
    const {value,done}=await reader.read();
    if(done) return text+decoder.decode();
    length+=value.length;
    if(length>5000000){
      await reader.cancel();
      throw Error('This example exceeds 5 MB.');
    }
    text+=decoder.decode(value,{stream:true});
  }
}
