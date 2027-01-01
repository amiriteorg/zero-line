import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {camera,route,distance,sun,destination,globeRing,vector} from '../src/atlas/sphere.js';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {pack} from '../scripts/atlas.mjs';

const world=JSON.parse(readFileSync('maps/countries-110m.geojson')).features;
const features={coarse:world,fine:pack(world)};
const close=(v,n,d=.001)=>assert.ok(Math.abs(v-n)<d,v+' expected '+n);

test('spherical distances, the date line and the June solstice',()=>{
  const a=[12.5683,55.6761],b=[151.2093,-33.8688];
  close(distance(a,b),16040,20);
  close(distance(a,destination(a,35,450)),450);
  const mid=route([174,20],[-174,20],.5);
  close(Math.abs(mid[0]),180);
  close(camera([180,0])(vector([-180,0]))[2],1);
  const noon=sun('2026-06-21T12:00Z');
  close(noon[0],.46,.1);
  close(noon[1],23.44,.05);
});

// Integrate the visible part on the original lon/lat grid. The Jacobian
// of orthographic projection is cos(latitude) times the view cosine.
function reference(ring,[lon,lat]){
  const rad=Math.PI/180;
  const phi=lat*rad;
  let area=0;
  const step=.08;
  for(let y=-90+step/2;y<90;y+=step){
    const hits=[];
    let [a,b]=ring.at(-1);
    for(const [x,v] of ring){
      if((b>y)!==(v>y)) hits.push(a+(x-a)*(y-b)/(v-b));
      a=x;
      b=v;
    }
    hits.sort((a,b)=>a-b);
    const c=Math.cos(y*rad);
    for(let i=1;i<hits.length;i+=2){
      const n=Math.ceil((hits[i]-hits[i-1])/step);
      const dx=(hits[i]-hits[i-1])/n;
      for(let j=0;j<n;j++){
        const x=hits[i-1]+(j+.5)*dx;
        const z=c*Math.cos(phi)*Math.cos((x-lon)*rad)+Math.sin(phi)*Math.sin(y*rad);
        area+=Math.max(z,0)*c*step*dx*rad*rad;
      }
    }
  }
  return area;
}
for(const code of ['RUS','FJI','ATA']){
  test(code+' horizon and flat land integral from eight directions',()=>{
    const g=world.find(f=>f.properties.ADM0_A3===code).geometry;
    const rings=g.type==='Polygon'?g.coordinates:g.coordinates.flat();
    for(const centre of [[0,0],[90,0],[-90,0],[180,0],[0,90],[0,-90],[135,-35],[45,55]]){
      const view=camera(centre);
      let expected=0,actual=0;
      for(const ring of rings){
        expected+=reference(ring,centre);
        const points=globeRing(ring.map(vector),view);
        let twice=0;
        for(let i=0;i<points.length;i++){
          const [x,y]=points[i], [u,v]=points[(i+1)%points.length];
          assert.ok(Math.hypot(x,y)<=1.000001);
          assert.ok(Math.hypot(x-u,y-v)<.35,'no seam across the disc');
          twice+=x*v-u*y;
        }
        actual+=Math.abs(twice/2);
      }
      close(actual,expected,expected*.02+(code==='FJI'?.000003:.00035));
    }
  });
}
function scene(text,options={}){
  const plan=prepare({table:parseTable(text),features,options:{kind:'globe',...options}});
  assert.ok(plan);
  return frame(plan,900,650,{still:true});
}
test('arcs, tracks, signed points and distance circles',()=>{
  const paths=scene('From,To,Amount\nCopenhagen,Paris,3\nParis,Copenhagen,9');
  const arcs=paths.items.filter(t=>t.role==='route');
  assert.equal(arcs.length,2);
  assert.notDeepEqual(arcs[0].points[10],arcs[1].points.at(-11));
  assert.ok(arcs[1].size>arcs[0].size);
  assert.equal(paths.items.filter(t=>t.role==='arrowhead').length,2);
  const path=scene('Track,Time,Latitude,Longitude,Wind\nOne,1,25,51,5\nOne,2,23,48,20\nOne,3,21,50,45');
  assert.equal(new Set(path.items.filter(t=>t.role==='track').map(t=>t.stroke)).size,2);
  const local=scene('City,Amount\nCopenhagen,8\nAarhus,-2',{kind:'locator',centre:'Copenhagen',radiusKm:100,zoom:12});
  const marks=local.items.filter(t=>t.role==='marker');
  assert.equal(marks.length,2);
  assert.notEqual(marks[0].fill,marks[1].fill);
  close(marks[0].r/marks[1].r,2);
  for(const role of ['locator','radius','scale','sign']) assert.ok(local.items.some(t=>t.role===role),role);
});

test('hiding a region refits the remaining data, and symbols sit over country shades',()=>{
  const table=parseTable('Country,Amount\nDenmark,8\nAustralia,10');
  const map=omit=>prepare({table,features:world,options:{kind:'map',region:'world',omit}}).map;
  const before=map(''),after=map('Australia');
  assert.equal(after.shapes.length,1);
  assert.ok(after.bounds[2]-after.bounds[0]<before.bounds[2]-before.bounds[0]);
  const local=scene('City,Amount,Country\nCopenhagen,5,Denmark\nParis,9,France',{shadeCountries:true});
  const region=local.items.find(t=>t.name==='Denmark'&&t.role==='land');
  assert.equal(region.fill,local.c.blue);
  assert.ok(local.items.indexOf(region)<local.items.findIndex(t=>t.role==='marker'));
});

test('reject damaged polygon coordinates before opening an atlas project',async()=>{
  const {readProject}=await import('../src/project.js');
  const original='City,Count\nParis,4\nRome,8';
  const p={format:'zero-line',version:1,original,table:parseTable(original),title:'',source:'',subtitle:'',corrections:[],
    options:{kind:'globe',geo:[{properties:{name:'broken'},geometry:{type:'Polygon',coordinates:[[null]]}}]}};
  assert.throws(()=>readProject(JSON.stringify(p)),/map settings/);
});
