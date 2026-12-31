import test from 'node:test';
import assert from 'node:assert/strict';
import {draw} from '../src/draw.js';
import {domain,measure,wrap} from '../src/layout.js';
import {parseTable} from '../src/data.js';
test('drawing is deterministic, escaped and includes zero',()=>{
  const table=parseTable('Year,Value\n2024,-9\n2025,2');
  const project={title:'<script>',table,options:{}};
  const svg=draw(project,320);
  assert.equal(svg,draw(project,320));
  assert.ok(svg.includes('&lt;script&gt;'));
  assert.ok(domain([-9,2]).ticks.includes(0));
});
test('long words wrap within reserved advances',()=>{
  assert.ok(wrap('WWWWWW hello everyone',50).every(s=>measure(s)<=50));
});
