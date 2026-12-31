import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {draw} from '../src/draw.js';
import {tags} from '../scripts/proof/tools.mjs';

const dated=names=>parseTable('When,Value\n'+names.map((s,i)=>s+','+(i+1)).join('\n'));
test('European month names, ISO weeks, reverse quarters and hours are time',()=>{
  for(const name of ['maj','mai','Mai','mei','mayo','maggio','maio','May']){
    assert.equal(dated([name+' 2024']).rows[0][0],'2024-05-01',name);
  }
  for(const name of ['okt','octobre','ottobre','octubre','outubro','oktober']){
    assert.equal(dated([name+' 2024']).rows[0][0],'2024-10-01',name);
  }
  assert.equal(dated(['Q1 2024']).rows[0][0],'2024-01-01');
  assert.equal(dated(['2024-W05']).rows[0][0],'2024-01-29');
  const table=dated(['2025-01-01 06:00','2025-01-01 12:00','2025-01-01 18:00']);
  assert.equal(table.columns[0].type,'date');
  const svg=draw({table,options:{kind:'lines'}});
  assert.match(svg,/06:00/);
  assert.match(svg,/18:00/);
  const sequence=dated(['Stage 1','Stage 2','Stage 3']);
  assert.equal(tags(draw({table:sequence,options:{kind:'bars'}}),'text','category')[0].text,'Stage 1');
});
