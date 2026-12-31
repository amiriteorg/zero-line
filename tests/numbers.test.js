import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {draw} from '../src/draw.js';
import {readerTable} from '../src/table.js';

function chart(text,numbers){
  return {table:parseTable(text),title:'Measurements',options:{kind:'bars',numbers}};
}
test('small measurements retain a common precision and counts stay whole',()=>{
  const svg=draw(chart('Name,Value\nA,0.0031\nB,0.00042'));
  assert.ok(svg.includes('>0.00310<')&&svg.includes('>0.00042<'));
  assert.ok(draw(chart('Name,Count\nA,82\nB,13')).includes('>82<'));
});
test('semicolon tables flag ambiguous groups and distinguish decimal fractions',()=>{
  const table=parseTable('By;Antal\nAarhus;1.234\nOdense;2.345\nAalborg;987');
  assert.equal(table.rows[0][1],1234);
  assert.ok(table.columns[1].ambiguous);
  assert.equal(parseTable('A;B\nx;0.123\ny;0.010').rows[0][1],.123);
});
test('grouping and decimal settings reach axes, labels and reader tables',()=>{
  const project=chart('Item;Amount\na;1.234,5\nb;2.000,0');
  assert.ok(draw(project).includes('>1.234,5<'));
  for(const [key,value,tick] of [['en','1,234.5','2,000'],['da','1.234,5','2.000'],['space','1 234,5','2 000']]){
    project.options.numbers=key;
    assert.ok(draw(project).includes('>'+value+'<'));
    assert.ok(readerTable(project,false).includes('>'+value+'<'));
    assert.ok(draw({...project,options:{numbers:key,kind:'vertical'}}).includes('>'+tick+'<'));
  }
});
