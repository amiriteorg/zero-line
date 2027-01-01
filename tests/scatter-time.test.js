import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {draft} from '../src/descriptions.js';

const project={table:parseTable('Country,Year,X,Y\nA,2000,1,2\nA,2002,2,4\nA,2003,4,8\nB,2000,3,6\nB,2003,1,2'),
  options:{kind:'scatter',highlight:'A',labelNames:'A, B',connect:true,equality:true,zone:'1, 3, 2, 4',trend:true}};
test('missing calendar years have neither made-up observations nor connecting segments',()=>{
  const plan=prepare(project);
  assert.deepEqual(plan.data.years,[2000,2001,2002,2003]);
  assert.equal(frame(plan,800,600,{time:1}).targets.length,0);
  const f=frame(plan,800,600,{time:3});
  const trails=f.items.filter(t=>t.role==='trail');
  assert.equal(trails.length,1);
  assert.equal(trails[0].points.length,2);
});
test('pinned names, quiet year, reference guides and regression in data units',()=>{
  const f=frame(prepare(project),800,600,{story:true,still:true});
  for(const role of ['watermark','equality','zone','regression']) assert.ok(f.items.some(t=>t.role===role),role);
  for(const name of ['A','B']) assert.ok(f.items.some(t=>t.role==='name'&&t.label===name));
  assert.match(draft(project),/Fitted line 2003 y = 2x\.$/);
});
