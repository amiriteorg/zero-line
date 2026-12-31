import assert from 'node:assert/strict';
import test from 'node:test';
import {parseTable,validate,correctCell} from '../src/data.js';
import {draw} from '../src/draw.js';
import {readerTable} from '../src/table.js';
import {tags} from '../scripts/proof/tools.mjs';

const sample=options=>({
  table:parseTable('Year,Estimate,Low,High\n2020,20,10,30\n2021,30,20,40\n2022,40,30,50'),
  options:{kind:'lines',...options},corrections:[]
});
test('share columns update when corrected and never divide by zero',()=>{
  const p=sample();
  p.table.columns.push({name:'Share',type:'percent',formula:{op:'share',a:1,b:3}});
  p.table.rawRows.forEach(row=>row.push(''));
  p.table=validate(p.table);
  assert.equal(p.table.rows[1][4],75);
  correctCell(p,1,1,'10');
  assert.equal(p.table.rows[1][4],25);
  correctCell(p,1,3,'0');
  assert.equal(p.table.rows[1][4],null);
});
test('publication theme controls font and focus colour',()=>{
  const svg=draw(sample({focus:1,theme:{serif:true,accent:'#943210'}}));
  assert.match(svg,/Times New Roman/);
  assert.equal(tags(svg,'polyline','series')[0].stroke,'#943210');
});
test('two notes on the same measurement remain separate',()=>{
  const p=sample({anchor:1,note:'First event',notes:[{anchor:1,noteSeries:1,note:'Second event'}]});
  const svg=draw(p,320);
  assert.match(svg,/1. First event/);
  assert.match(svg,/2. Second event/);
  assert.equal(new Set(tags(svg,'text','note').map(t=>t.x)).size,2);
});
test('footnotes are escaped and separate from sources',()=>{
  const p={...sample(),footnote:'A < B',source:'Report'};
  for(const markup of [draw(p),readerTable(p)]){
    assert.match(markup,/A &lt; B/);
    assert.match(markup,/Source: Report/);
  }
});
test('uncertainty bounds add a band without extra series',()=>{
  const svg=draw(sample({lower:2,upper:3}));
  assert.equal(tags(svg,'polygon','interval').length,1);
  assert.equal(tags(svg,'polyline','series').length,1);
});
test('selected table columns can have shading and a trend',()=>{
  const html=readerTable(sample({heat:2,sparkFrom:1,sparkTo:3}));
  assert.equal(tags(html,'svg').length,3);
  assert.equal((html.match(/background:rgb/g)||[]).length,3);
});
test('author sort applies to fallback HTML without rearranging input',()=>{
  const p=sample({sortBy:1,descending:true});
  assert.match(readerTable(p),/<tbody><tr><th scope="row">2022</);
  assert.equal(p.table.rows[0][0],2020);
});
test('a named polygon has a direct label',()=>{
  const p=sample({kind:'map',region:'custom',mapNames:true});
  p.table=parseTable('Region,Count\nIsland,10');
  const features=[{properties:{name:'Island'},geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,1],[0,0]]]}}];
  assert.equal(tags(draw(p,600,false,{features}),'text','place')[0]?.text,'Island');
});
