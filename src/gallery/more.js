import {parseTable} from '../data.js';

export const more={
  storms:{
    title:'Storms leave a quiet belt at the equator',
    subtitle:'4,103 tropical storms since 1980. Wind speed in knots runs from blue to orange. The newest tracks glow.',
    source:'NOAA NCEI · IBTrACS v04r01 and Natural Earth · public domain',
    options:{kind:'globe',centre:'155, 9',mapNames:false}
  },
  income:{
    title:'Oman gained the most years of life',
    subtitle:'Life expectancy rose by 40.91 years as income per person grew from $2,612 to $18,005. Five-year averages of estimates for 1960–64 and 2020–24.',
    source:'World Bank · WDI · CC BY 4.0 · 16 Dec 2026',
    options:{kind:'scatter',highlight:'Oman',labelNames:'Oman',logIncome:true,markYears:[1960,2024],decimals:2}
  },
  ice:{
    title:'The smallest summer ice cover came in 2012',
    subtitle:'Arctic sea ice in million km². Bolder lines mark later years. The record starts in 1978 with readings every other day. We show daily data from 1988.',
    source:'Fetterer et al. · NSIDC Sea Ice Index v4 · citation required · doi:10.7265/a98x-0f50',
    options:{kind:'cycle',highlight:'2012',decimals:2}
  },
  seats:{
    title:'EPP and S&D fall short. Add Renew and they pass 359',
    subtitle:'One dot per occupied seat in the European Parliament. Groups run from left to right, with non-attached members shown separately at the end.',
    source:'© European Union 2027 · European Parliament · europarl.europa.eu/plenary/en/hemicycle.html · reuse with credit',
    options:{kind:'seats',coalition:['EPP','S&D','Renew']}
  },
  power:{
    title:'Italy gets most of its imported electricity from two neighbours',
    subtitle:'France and Switzerland supplied 78% in 2024. The arrows connect capitals and show terawatt-hours.',
    source:'Eurostat · nrg_ti_eh · © EU 2026 · CC BY 4.0 · Natural Earth public domain',
    options:{kind:'locator',fitRoutes:true,decimals:0}
  },
  co2:{
    title:'427.35 ppm',
    subtitle:'The 2025 mean at Mauna Loa. Monthly carbon dioxide levels rise and fall with the seasons, but climb from year to year.',
    source:'NOAA GML · public domain · early data from C. D. Keeling, Scripps · Maunakea during the 2022–23 eruption gap',
    options:{kind:'lines',thin:true,decimals:2,annual:{year:2025,mean:427.35}}
  }
};
export function moreProject(key,text,night){
  if(!Object.hasOwn(more,key)) throw Error('Unknown example.');
  const {title,subtitle,source,options}=more[key];
  return {format:'zero-line',version:1,original:text,table:parseTable(text),corrections:[],title,subtitle,source,
    options:{...options,live:true,night,description:subtitle}};
}

export async function expand(encoded,tracks=false){
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const reader=stream.getReader();
  const decoder=new TextDecoder();
  let length=0,text='';
  const chunks=[];
  while(true){
    const {value,done}=await reader.read();
    if(done){
      if(!tracks) return text+decoder.decode();
      const raw=new Uint8Array(length);
      let offset=0;
      for(const chunk of chunks){
        raw.set(chunk,offset);
        offset+=chunk.length;
      }
      return raw[0]===83?decoder.decode(raw):unpackTracks(raw);
    }
    length+=value.length;
    if(length>5000000){
      await reader.cancel();
      throw Error('This example exceeds 5 MB.');
    }
    if(tracks) chunks.push(value);
    else text+=decoder.decode(value,{stream:true});
  }
}

function unpackTracks(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const rows=['Storm,Year,Wind,Path'];
  let i=0;
  function word(){
    i+=2;
    return view.getUint16(i-2);
  }
  function delta(){
    const n=view.getInt8(i++);
    if(n!==-128) return n;
    i+=2;
    return view.getInt16(i-2);
  }
  const decoder=new TextDecoder();
  while(i<bytes.length){
    const id=decoder.decode(bytes.subarray(i,i+13));
    i+=13;
    const year=word(),peak=bytes[i++],count=word();
    if(!/^\d{7}[NS]\d{5}$/.test(id)) throw Error('Invalid storm ID.');
    let x=0,y=0;
    const fixes=[];
    for(let j=0;j<count;j++){
      x+=delta();
      y+=delta();
      fixes.push(x+'/'+y+'/'+bytes[i++]);
    }
    rows.push([id,year,peak,fixes.join(' ')].join(','));
  }
  return rows.join('\n')+'\n';
}
