import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {vector} from '../src/motion/svg.js';
import {facts} from '../src/motion/inspect.js';

const project={title:'North is ahead',subtitle:'The latest results',table:parseTable('Country,2020,2021,2022\nNorth,12,22,32\nSouth,2,3,8'),
  options:{kind:'bars',detailFields:'2022, Country, 2020',detailDigits:2,spark:'line',keyWord:'North',highlight:'North',
    titleURL:'https://example.org/',introURL:'javascript:alert(1)'}};
test('author order, number precision, all years accessible, safe title link',()=>{
  const f=frame(prepare(project),800,600,{still:true,night:false});
  const hit=f.targets.find(t=>t.name==='North');
  const info=facts(f,hit);
  assert.deepEqual(info.rows,['2022  32.00','Country  North','2020  12.00']);
  assert.match(info.description,/2021.*22.00/);
  const svg=vector(f);
  assert.ok(svg.includes('href="https://example.org/"'));
  assert.ok(!svg.includes('javascript:'));
  assert.equal(f.items.find(t=>t.role==='title-key').fill,f.c.blue);
});
