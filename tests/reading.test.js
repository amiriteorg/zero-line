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
test('natural summaries follow the language, skip gaps and cover starts, ends and extremes',()=>{
  for(const [code,high,low] of [['en','Highest','Lowest'],['da','Højest','Lavest'],['de','Höchstwert','Tiefstwert'],['fr','Maximum','Minimum'],['es','Máximo','Mínimo']]){
    const line=project('Year,Load\n2019,3\n2020,\n2021,8\n2022,1\n2023,5','lines',code);
    const description=audit.draft(line);
    for(const word of ['Load','2019','2023','2021','2022','3','8','1','5',high,low]) assert.ok(description.includes(word),description);
    const bars=audit.draft(project('Town,Sales\nHill,19\nPort,3\nCity,8','bars',code));
    for(const word of ['Hill','19','Port','3',high,low]) assert.ok(bars.includes(word),bars);
    const leader=audit.draft(project('Year,A,B\n2020,4,5\n2021,6,9','lines',code));
    assert.match(leader,/B.*2021.*9/);
  }
  assert.doesNotMatch(audit.draft(project('Town,N\nPort,4','table')),/1 rows/);
});
test('weights and lengths convert to a common unit without mixing dimensions',()=>{
  for(const [input,expected,unit] of [
    ['A,120 g\nB,1.2 kg\nC,5 g',[120,1200,5],'g'],
    ['A,1.2 km\nB,35 cm\nC,30 m',[1200,.35,30],'m']
  ]){
    const p=project('Name,Value\n'+input,'bars');
    assert.deepEqual(p.table.rows.map(r=>r[1]),expected);
    assert.equal(p.table.columns[1].unit,unit);
    assert.ok(tags(draw(p),'text','amount').every(t=>t.text.endsWith(' '+unit)));
  }
  const t=parseTable('Name,Value\nA,1 kg\nB,2 m');
  assert.ok(t.rows.some(r=>!Number.isFinite(r[1])));
});
test('money ticks match their series in lines, columns and scatter',()=>{
  for(const kind of ['lines','vertical','scatter']){
    const svg=draw(project('Year,Revenue,Costs\n2022,$1250,$50\n2023,$1300,$950',kind));
    assert.ok(tags(svg,'text','ytick').every(t=>t.text.includes('$')),kind);
  }
});
test('stack highlight uses one strong colour with legible neutral comparisons',()=>{
  const p=project('Country,Hydro,Other\nNorth,70,30\nSouth,30,70','stacked');
  p.options.stackFocus=1;
  for(const dark of [true,false]){
    const [main,other]=tags(draw(p,600,dark),'rect','bar');
    assert.match(other.fill,/^#(..)\1\1$/);
    assert.doesNotMatch(main.fill,/^#(..)\1\1$/);
  }
});
