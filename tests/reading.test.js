import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {draw} from '../src/draw.js';
import {tags} from '../scripts/proof/tools.mjs';
import * as audit from '../src/audit.js';

const project=(data,kind='lines',language='en')=>({table:parseTable(data),options:{kind,language},title:'Results'});
test('preserve unlabelled observations, explicit headings and source line numbers',()=>{
  const text='2020,5\n2021,6\n2022,7';
  const t=parseTable(text);
  assert.deepEqual(t.rowNumbers,[1,2,3]);
  assert.deepEqual(t.rows[0],[2020,5]);
  assert.equal(t.columns[1].name,'Column 2');
  assert.equal(parseTable(text,{headings:true}).columns[0].name,'2020');
  assert.equal(parseTable('2024-01,3\n2024-02,9').rows.length,2);
  assert.equal(parseTable('Town,2019,2020\nA,2,3\nB,4,6').rows.length,2);
});
