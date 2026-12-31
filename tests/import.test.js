import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {draw} from '../src/draw.js';
import {tags,points} from '../scripts/proof/tools.mjs';

test('currency symbols and codes retain numeric value and unit',()=>{
  for(const [raw,unit,n] of [['kr. 9.500,00','kr.',9500],['$1200','$',1200],['450.75 USD','USD',450.75]]){
    const table=parseTable('Item,Cost\nRent,"'+raw+'"');
    assert.equal(table.rows[0][1],n);
    assert.equal(table.columns[1].currency,unit);
    assert.ok(tags(draw({table,options:{kind:'bars'}}),'text','amount')[0].text.includes(unit));
  }
});
test('a table with empty measurements reports missing values',()=>{
  assert.throws(()=>parseTable('Name;2024;2025\nNorth;;\nSouth;;'),/empty|missing/i);
});
test('calendar periods use elapsed time and label both endpoints',()=>{
  for(const [dates,start,end,ratio] of [
    [['1/2/2025','2/2/2025','13/2/2025','28/2/2025'],'1 Feb 2025','28 Feb 2025',1/27],
    [['2024-Q1','2024-Q2','2025-Q1'],'Q1 2024','Q1 2025',91/366],
    [['2023-01','2023-03','2023-08'],'Jan 2023','Aug 2023',59/212],
    [['2023-01-01','2023-03-01','2023-08-01'],'Jan 2023','Aug 2023',59/212],
    [['2021-01-01','2022-01-01','2025-01-01'],'2021','2025',365/1461]
  ]){
    const table=parseTable('When,Reading\n'+dates.map((d,i)=>d+','+i).join('\n'));
    assert.equal(table.columns[0].type,'date');
    const chart=draw({table,options:{kind:'lines'}},320);
    const ticks=tags(chart,'text','xtick');
    assert.equal(ticks[0].text,start);
    assert.equal(ticks.at(-1).text,end);
    const x=points(tags(chart,'polyline')[0]).map(pt=>pt[0]);
    assert.ok(Math.abs((x[1]-x[0])/(x.at(-1)-x[0])-ratio)<.0001);
  }
});

test('short and uneven year ranges show the final year',()=>{
  for(const years of [2,10,26,46]){
    const table=parseTable('Year,Cost\n'+Array.from({length:years},(_,j)=>(1980+j)+','+j).join('\n'));
    const ticks=tags(draw({table,options:{kind:'lines'}},320),'text','xtick');
    assert.equal(ticks.at(-1).text,String(1980+years-1));
  }
});
