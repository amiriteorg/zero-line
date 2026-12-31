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
test('leading zero, postal and telephone identifiers keep their spelling',()=>{
  for(const [name,id] of [['Code','007'],['Postcode','2400'],['ZIP code','12345'],['Phone','+4512345678'],['Telephone','87654321']]){
    const p=project(name+',Value\n'+id+',4\n008,8','bars');
    assert.equal(p.table.rows[0][0],id);
    assert.ok(draw(p).includes('>'+id+'<'));
  }
  assert.equal(parseTable('Year,Value\n2023,1\n2024,2').columns[0].type,'number');
});
