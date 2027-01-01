import {readFileSync} from 'node:fs';

// Delta-code millidegrees, with short varints for nearby vertices.
export function pack(features,lakes=[]){
  const bytes=[];
  function write(n){
    while(n>=128){
      bytes.push((n&127)|128);
      n>>>=7;
    }
    bytes.push(n);
  }
  function rings(list){
    write(list.length);
    for(const ring of list){
      write(ring.length);
      const last=[0,0];
      for(const point of ring){
        for(let i=0;i<2;i++){
          const v=Math.round(point[i]*1000);
          const d=v-last[i];
          last[i]=v;
          write((d<<1)^(d>>31));
        }
      }
    }
  }
  for(const {geometry:g} of features) rings(g.type==='Polygon'?g.coordinates:g.coordinates.flat());
  rings(lakes);
  return {names:features.map(f=>f.properties.NAME),points:Buffer.from(bytes).toString('base64')};
}

export function atlas(){
  const read=file=>JSON.parse(readFileSync('maps/'+file));
  return pack(read('countries-50m.geojson').features,read('lakes.json'));
}
