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
