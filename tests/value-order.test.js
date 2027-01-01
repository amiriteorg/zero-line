import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {collection} from '../scripts/collection.mjs';
import {galleryProject} from '../src/gallery/project.js';

function picture(kind,csv,w,options={}){
  return frame(prepare({table:parseTable(csv),options:{kind,...options}}),w,680,{still:true});
}
const marks=(scene,role)=>scene.items.filter(t=>t.role===role);
const end=t=>t.points.at(-1).at(-1);

// Compare every pair in the drawing, independently of domains and hit targets.
// Positive values increase up, right or outwards. A stack uses thickness.
function order(values,positions){
  assert.ok(values.length>=2);
  assert.equal(positions.length,values.length);
  for(const [i,a] of values.entries()){
    assert.ok(Number.isFinite(positions[i]));
    for(const [j,b] of values.entries()){
      if(a>b) assert.ok(positions[i]>positions[j],a+' must outrank '+b+' at '+positions[i]+' vs '+positions[j]);
    }
  }
}

const years='Year,A,B,C\n2021,40,20,60\n2022,10,50,30\n2023,70,30,50';
const amounts=[70,30,50];
const rows='Name,Start,Finish\nA,40,70\nB,20,30\nC,60,50';
const single='Name,Amount\nA,70\nB,30\nC,50';
const byIndex=items=>items.sort((a,b)=>a.record[0]-b.record[0]);
for(const w of [390,1440]){
  test('rail order and shared scale at '+w,()=>{
    const project=galleryProject(collection.find(e=>e.id==='trains'),false);
    const plan=prepare(project);
    const scene=frame(plan,w,530,{story:true,still:true});
    const paths=byIndex(marks(scene,'ridge'));
    order([82.6,112.4,102,56.6],paths.map(t=>-t.points.at(-2).at(-1)));
    assert.ok(marks(scene,'axis').length>=3);
    const zero=marks(scene,'axis').find(t=>t.label==='0');
    assert.ok(marks(scene,'grid').some(t=>t.points[0][1]===zero.y));
    for(const name of ['UK','France','Germany','Italy']) assert.ok(scene.items.some(t=>t.label===name),name);
    for(const row of project.table.rows){
      const k=row[0]-1995;
      order(row.slice(1),paths.map(t=>zero.y-t.points[k].at(-1)));
    }
  });

  for(const kind of ['lines','area','zero','climb','rank','bars','vertical','small','stream']){
    test(kind+' value order at '+w,()=>{
      const f=picture(kind,years,w);
      const points=role=>byIndex(marks(f,role));
      if(kind==='bars') return order(amounts,points('bars').map(t=>t.width));
      if(kind==='vertical') return order(amounts,points('column').map(t=>t.height));
      if(kind==='zero') return order(amounts,points('country').map(t=>t.x));
      if(kind==='rank') return order(amounts,points('rank').map(t=>-t.y));
      if(kind==='stream'){
        const edges=points('boundary');
        return order(amounts,amounts.map((_,i)=>end(edges[2*i])-end(edges[2*i+1])));
      }
      const paths=points(kind==='climb'?'ridge':'series');
      if(kind==='small'){
        const bases=f.items.filter(t=>t.type==='path'&&t.points.length===2&&!t.role&&t.stroke===f.c.hair);
        assert.equal(bases.length,paths.length);
        return order(amounts,paths.map((t,i)=>end(bases[i])-end(t)));
      }
      order(amounts,paths.map(t=>-end(t)));
    });
  }
  for(const kind of ['arrows','dots','grouped','clusters','columns','stacked']){
    test(kind+' both measurements at '+w,()=>{
      const f=picture(kind,rows,w);
      const paired=['arrows','dots','grouped'].includes(kind);
      const values=[[40,70],[20,30],[60,50]];
      const score=[];
      for(const [i,row] of values.entries()){
        for(const [j,value] of row.entries()){
          const tag=paired?kind==='grouped'&&!j?'before':kind:'column';
          const mark=marks(f,tag).find(t=>t.record[0]===i&&(paired||t.record[1]===j));
          const size=mark.points?mark.points[j][0]:kind==='grouped'||kind==='stacked'?mark.width:mark.height;
          score.push([kind==='stacked'?value/(row[0]+row[1]):value,size]);
        }
      }
      order(score.map(a=>a[0]),score.map(a=>a[1]));
    });
  }
  test('population, waterfall, distributions and scatter at '+w,()=>{
    const pyramid=picture('pyramid','Age,Men,Women\n0–9,19,32\n10–19,23,11',w);
    order([19,23,32,11],['male','female'].flatMap(role=>marks(pyramid,role).map(t=>t.width)));
    const bridge=picture('waterfall','Step,Change\nOpening,100\nSales,30\nCost,-50\nClosing,80',w);
    order([100,30,50,80],marks(bridge,'bridge').map(t=>t.width));
    const dist=picture('distribution',single,w,{binWidth:10});
    order(amounts,byIndex(marks(dist,'sample')).map(t=>t.x));
    const scatter=picture('scatter',rows,w);
    const dots=byIndex(marks(scatter,'bubble'));
    order(amounts,dots.map(t=>-t.y));
    order([40,20,60],dots.map(t=>t.x));
  });
  test('calendar radii at '+w,()=>{
    const values=[9,2,7,3,6,5,4,8,1,12,10,11];
    const csv='Month,2024\n'+values.map((v,i)=>[i+1,v]).join('\n');
    for(const kind of ['cycle','radial']){
      const f=picture(kind,csv,w);
      const ring=marks(f,'zero-ring')[0].points;
      const x=ring[0][0],y=(Math.min(...ring.map(p=>p[1]))+Math.max(...ring.map(p=>p[1])))/2;
      const radius=([a,b])=>Math.hypot(a-x,b-y);
      const distances=kind==='cycle'?values.map((_,i)=>radius(marks(f,'cycle')[0].points[16*i])):
        marks(f,'radial').map(t=>Math.max(...t.points.map(radius)));
      order(values,distances);
    }
  });
  test('flow preserves thickness between unequal numbers of nodes at '+w,()=>{
    const f=picture('flow','From,To,Amount\nA,C,49\nB,C,1\nB,D,24\nB,E,26',w);
    const ribbons=marks(f,'ribbon');
    const left=ribbons.map(t=>end(t)-t.points[0][1]);
    order([49,1,24,26],left);
    ribbons.forEach((t,i)=>assert.ok(Math.abs(left[i]-(t.points[2][1]-t.points[1].at(-1)))<1e-6));
    order([49,51,50,24,26],['from','to'].flatMap(role=>marks(f,role).map(t=>t.height)));
  });
}
