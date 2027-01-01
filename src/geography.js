import {specialData,localEurope} from './motion/special.js';
import {match,nameOf} from './map.js';
const builtIn=BORDERS;
export function borders(o,table){
  if(o.kind==='globe'||o.kind==='locator') return {fine:builtIn.fine,coarse:builtIn.world};
  if(o.kind==='places'){
    const points=table&&specialData(table,'places');
    return points&&localEurope(points.series)?builtIn.europe:builtIn.world;
  }
  if(o.kind==='map') return o.region==='custom'?o.geo:builtIn[o.region||'europe'];
}

function distance(a,b){
  const prev=Array.from({length:b.length+1},(_,i)=>i);
  for(const [i,c] of [...a].entries()){
    let last=prev[0]++;
    for(let j=1;j<=b.length;j++){
      const saved=prev[j];
      prev[j]=Math.min(last+Number(c!==b[j-1]),prev[j-1]+1,saved+1);
      last=saved;
    }
  }
  return prev[b.length];
}

export function mapControls(panel,project,update,choice,field){
  const o=project.options;
  const features=borders(o);
  const areas=[['europe','Europe'],['world','World']];
  if(o.geo) areas.push(['custom','My borders']);
  choice('region','Map',areas);
  areasFile(panel,update);
  colours(panel,project,update,choice,field,features);
}
export function areasFile(panel,update){
  const label=document.createElement('label');
  label.innerHTML='Open GeoJSON<input type="file" id="geo" accept=".json,.geojson">';
  const input=label.lastChild;
  panel.append(label);
  input.onchange=async()=>{
    try{
      const data=JSON.parse(await input.files[0].text());
      if(!data.features?.length||!data.features.every(f=>{
        const g=f.geometry;
        if(!f.properties||!nameOf(f)||!['Polygon','MultiPolygon'].includes(g.type)) return false;
        const rings=g.type==='Polygon'?g.coordinates:g.coordinates.flat();
        return rings.length&&rings.every(r=>r.length>=4&&r.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<=180&&Math.abs(y)<=90));
      })) throw Error();
      update('geo',data.features);
    }catch{
      label.append(' Choose a GeoJSON collection of named polygons.');
    }
  };
}
function colours(panel,project,update,choice,field,features){
  const o=project.options;
  choice('method','Colour limits',[['round','Round numbers'],['equal','Equal groups'],['custom','My limits']]);
  if(o.method==='custom') field('limits','Four increasing limits, separated by commas');
  const {values,missing}=match(features,project.table.rows,o);
  const report=document.createElement('p');
  report.textContent=values.size+' matched';
  panel.append(report);
  for(const name of missing){
    const nearest=features.map(nameOf).sort((a,b)=>distance(name,a)-distance(name,b)).slice(0,3);
    const row=document.createElement('div');
    row.textContent='No match for '+name+' ';
    for(const place of nearest){
      const button=document.createElement('button');
      button.textContent=place;
      button.onclick=()=>update('matches',{...o.matches,[name]:place});
      row.append(button);
    }
    panel.append(row);
  }
}
