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

test('a series colour too pale for the page leaves the title legible',()=>{
  const options={...project.options,colors:{1:'#eeeeee'}};
  const f=frame(prepare({...project,options}),800,600,{still:true,night:false});
  assert.ok(f.contrastWarning);
  assert.ok(!f.items.some(t=>t.role==='title-key'));
  assert.ok(f.items.some(t=>t.role==='title'&&t.label===project.title));
});

test('subtitle and note links stay on their own text in the exported SVG',()=>{
  const options={...project.options,introURL:'https://example.org/about',noteURL:'https://example.org/notes'};
  const f=frame(prepare({...project,options,footnote:'Preliminary counts'}),800,600,{still:true});
  const svg=vector(f);
  assert.match(svg,/<a href="https:\/\/example\.org\/about"><text class="intro"[^>]*>The latest results<\/text><\/a>/);
  assert.match(svg,/<a href="https:\/\/example\.org\/notes"><text class="credit"[^>]*>Preliminary counts<\/text><\/a>/);
});
