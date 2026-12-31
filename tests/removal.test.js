import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {remove,restoreExcluded} from '../src/removal.js';
import {readProject} from '../src/project.js';

test('restore only source notes after removal and retain corrected cells',()=>{
  const original='Example\nYear,A,B,C\n2020,2,7,9\n2021,3,8,2\n2022,4,9,1\nSource: original';
  const p={format:'zero-line',version:1,original,table:parseTable(original),title:'Title',subtitle:'',source:'',corrections:[],options:{kind:'lines',focus:3,noteSeries:2,note:'Check',anchor:2,band:[1,2],from:1,to:2,shade:true,colors:{2:'#000000'}}};
  remove(p,'row',0);
  remove(p,'column',1);
  assert.deepEqual(p.options.band,[0,1]);
  assert.equal(p.options.focus,2);
  assert.equal(p.options.noteSeries,1);
  assert.equal(p.options.colors[1],'#000000');
  p.table.rawRows[0][1]='77';
  restoreExcluded(p);
  assert.deepEqual(p.table.rowNumbers,[1,4,5,6]);
  assert.deepEqual(p.table.rows[1],[2021,77,2]);
  assert.equal(p.options.anchor,2);
  assert.deepEqual(p.options.band,[1,2]);
  assert.deepEqual(readProject(JSON.stringify(p)).table,p.table);
  remove(p,'row',2);
  assert.ok(!p.options.note&&!p.options.band);
});
test('removing the only percentage field does not convert counts to percentages',()=>{
  const table=parseTable('Year,Count,Share\n2025,30,25%');
  const p={table,options:{kind:'lines',percent:true},corrections:[]};
  remove(p,'column',2);
  assert.equal(p.options.percent,false);
});
