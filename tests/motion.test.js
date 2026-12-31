import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseTable} from '../src/data.js';
import {motionData,choices,at,apportion} from '../src/motion/data.js';

function example(name,kind){
  return {table:parseTable(readFileSync('examples/'+name+'.csv','utf8')),options:{kind}};
}
test('annual tables in either orientation, gaps stay missing',()=>{
  const wide=motionData(example('all-countries','zero'));
  assert.equal(wide.series.length,40);
  assert.equal(wide.years.length,26);
  assert.equal(wide.series.find(s=>s.name==='Denmark').values.at(-1),71);
  const tall=motionData(example('wind-and-solar-by-year','climb'));
  assert.deepEqual(tall.years,wide.years);
  assert.equal(at([3,null,5],.25),null);
  assert.equal(at([3,null,5],0),3);
  assert.equal(at([3,5],.25),3.5);
});
test('only recommend compatible types, preserve all parts and all 1000 lights',()=>{
  const data=motionData(example('denmark-by-source','lights'));
  assert.equal(data.series.length,8);
  assert.deepEqual(apportion([1,1,1]),[334,333,333]);
  for(const [i] of data.years.entries()){
    assert.equal(apportion(data.series.map(s=>s.values[i])).reduce((a,b)=>a+b),1000);
  }
  assert.deepEqual(choices(parseTable('Year,North,South\n2020,-2,3\n2021,0,1')),['zero']);
  assert.deepEqual(choices(parseTable('Name,Income\nSam,8\nAlex,5')),[]);
});
test('matrix and annual flow tables conserve values without inventing categories',()=>{
  const matrix=motionData(example('mix-2025','flow'));
  assert.equal(matrix.destinations.length,8);
  assert.equal(matrix.series.length,9);
  const table=parseTable('From,To,Year,Amount\nA,B,2020,7\nA,C,2020,9\nA,B,2021,13');
  const data=motionData({table,options:{kind:'flow'}});
  assert.deepEqual(data.years,[2020,2021]);
  assert.deepEqual(data.links.map(l=>l.values),[[7,13],[9,0]]);
});

import {scene,spring,width} from '../src/motion/scene.js';
import {vector} from '../src/motion/svg.js';
import {tags} from '../scripts/proof/tools.mjs';
test('critically damped growth and vector output retain shape, label, and value',()=>{
  let last=0;
  for(let i=0;i<=100;i++){
    const u=spring(i/100);
    assert.ok(u>=last&&u<=1);
    last=u;
  }
  assert.equal(last,1);
  const frame=scene(390,844,true);
  frame.dot(25,75,5,frame.c.blue,1,{record:[4,21]});
  frame.text('<Test>',60,75,14);
  const svg=vector(frame);
  assert.match(svg,/&lt;Test&gt;/);
  assert.equal(tags(svg,'circle')[0]['data-record'],'[4,21]');
  assert.ok(width('United Kingdom',12)>80);
});

import {prepare,frame} from '../src/motion/frame.js';
import {examples} from '../scripts/proof/motion-examples.mjs';

test('ridges fill the plot and tiny shares stay legible',()=>{
  const climb=frame(prepare(examples[0]),390,844);
  assert.ok(Math.min(...climb.targets.map(t=>t.y))<climb.top+(climb.bottom-climb.top)*.15);
  const lights=frame(prepare(examples[3]),390,844);
  assert.ok(lights.items.some(it=>it.label==='<0.1%'));
});

test('moving lights and countries keep distinct positions and identities',()=>{
  for(const [index,role] of [[1,'country'],[3,'light']]){
    const plan=prepare(examples[index]);
    for(const [w,h] of [[390,844],[1280,800]]){
      for(let j=0;j<=100;j++){
        const f=frame(plan,w,h,{time:j/4});
        const points=f.items.filter(m=>m.role===role).sort((a,b)=>a.x-b.x);
        const count=index===3?1000:plan.data.series.filter(s=>s.values[Math.floor(j/4)]!==null&&s.values[Math.ceil(j/4)]!==null).length;
        assert.equal(new Set(points.map(m=>m.record[0])).size,count);
        for(const [k,p] of points.entries()){
          for(let l=k+1;l<count&&points[l].x-p.x<2*p.r;l++){
            const q=points[l];
            assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=p.r+q.r-1e-6,role+' '+j+' '+w);
          }
        }
      }
    }
  }
});

test('scrubbing, switching scales and resizing reuse only matching contours',()=>{
  const stream=examples[2];
  const plan=prepare(stream);
  for(const [w,h,mode,time,grow] of [[390,844,0,9,1],[390,844,0,4.4,1],[390,844,1,7,1],
    [390,844,2,7.8,1],[390,844,0,4.4,.4],[1280,800,0,8.5,1],[390,844,0,1.1,1]]){
    const state={time,mode,grow};
    const stored=vector(frame(plan,w,h,state));
    const fresh=vector(frame(prepare(stream),w,h,state));
    assert.equal(stored,fresh);
  }
});

test('playback keeps the last reached year, precision and percent convention',()=>{
  const plan=prepare(examples[0]);
  for(const time of [0,.5,20.8,25]){
    const f=frame(plan,1280,800,{time,playing:true});
    const year=f.items.find(m=>m.role==='year');
    assert.equal(year.label,String(2000+Math.floor(time)));
    assert.ok(year.size>60);
    assert.match(f.items.find(m=>m.role==='value').label,/^\d+\.\d%$/);
    assert.equal(f.items.filter(m=>m.type==='rect'&&m.width>12).length,0);
  }
  const danish=prepare({...examples[0],options:{...examples[0].options,language:'da',numbers:'da'}});
  assert.equal(frame(danish,390,844).format(71),'71,0 %');
});

test('balanced phone title and moving labels stay with the data',()=>{
  const zero=frame(prepare(examples[1]),390,844);
  assert.ok(zero.items.filter(m=>m.role==='title').every(m=>m.label.includes(' ')));
  const flow=prepare(examples[4]);
  const name=grow=>frame(flow,390,844,{grow}).items.find(m=>m.label==='Denmark');
  assert.ok(name(.85).y>name(1).y+30);
  const stream=frame(prepare(examples[2]),1280,800,{time:3});
  assert.ok(stream.items.find(m=>m.label==='Wind').x<500);
  assert.ok(!stream.items.some(m=>m.label==='Other renewables'));
});
