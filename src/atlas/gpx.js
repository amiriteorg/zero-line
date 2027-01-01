// Keep segment boundaries, including GPX tracks with several legs.
export function readGPX(text){
  if(/<!DOCTYPE/i.test(text)) throw Error('GPX cannot include a document type.');
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if(doc.documentElement.localName!=='gpx'||doc.querySelector('parsererror')) throw Error('Check the GPX file.');
  const rows=[];
  const segments=doc.querySelectorAll('trkseg,rte');
  for(const [i,s] of segments.entries()){
    const name=s.parentElement.querySelector('name')?.textContent||'Track';
    const label='"'+name.replaceAll('"','""')+' '+(i+1)+'"';
    for(const p of s.querySelectorAll('trkpt,rtept')){
      const lat=p.getAttribute('lat'),lon=p.getAttribute('lon');
      const time=p.querySelector('time')?.textContent;
      const ele=p.querySelector('ele')?.textContent;
      if(!lat||!lon||Math.abs(+lat)>90||Math.abs(+lon)>180||![+lat,+lon].every(Number.isFinite)) throw Error('Check GPX coordinates.');
      rows.push([label,time,+lat,+lon,ele]);
    }
  }
  if(rows.length<2) throw Error('Choose a GPX track or route with at least two points.');
  const dated=rows.every(r=>Number.isFinite(Date.parse(r[1])));
  const heights=rows.every(r=>r[4]!=null&&Number.isFinite(+r[4]));
  const start=Date.parse(rows[0][1]);
  return ['Track,Time,Latitude,Longitude,'+(heights?'Elevation':'Order'),...rows.map(([name,time,lat,lon,ele],i)=>
    [name,dated?(Date.parse(time)-start)/1000:i,lat,lon,heights?+ele:i+1].join(','))].join('\n');
}
