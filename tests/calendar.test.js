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
test('all years with room, even steps and both endpoints at smaller widths',()=>{
  for(const count of [3,6,10,26,46]){
    const table=dated(Array.from({length:count},(_,i)=>2000+i));
    for(const width of [320,600,900]){
      const ticks=tags(draw({table,options:{kind:'lines'}},width),'text','xtick').map(t=>+t.text);
      assert.equal(ticks[0],2000);
      assert.equal(ticks.at(-1),1999+count);
      if(count<=10&&width>=600) assert.equal(ticks.length,count);
      assert.ok(ticks.every((v,i)=>!i||v-ticks[i-1]===ticks[1]-ticks[0]));
    }
  }
});
