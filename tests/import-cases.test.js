import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {suggestion} from '../src/suggest.js';

const selected=text=>suggestion(parseTable(text))[0];
const draw=(text,kind,options={})=>frame(prepare({table:parseTable(text),options:{kind,...options}}),390,720,{still:true});
test('running balances at the end and in the middle are counted once',()=>{
  const text='Step,Amount\nRevenue,1250\nMaterials,-480\nWages,-390\nSubtotal,380\nRent,-95\nEnergy,-41\nOther income,18\nProfit,262';
  const marks=draw(text,'waterfall').items.filter(i=>i.role==='bridge');
  assert.equal(marks.length,8);
  assert.deepEqual(marks[3].record,[3,0,380]);
  assert.deepEqual(marks.at(-1).record,[7,0,262]);
  const plain='Item,Change\nShop,10\nWeb,20\nMarket,30';
  assert.equal(draw(plain,'waterfall').data.series.at(-1).finish,30);
  assert.equal(draw(plain,'waterfall',{addChanges:[2]}).data.series.at(-1).finish,60);
});

test('nearby stations are spread, labelled and warned about the shoreline',()=>{
  const text='Station,Lat,Lon,Count\nCentral,55.67,12.56,98\nNorth,55.68,12.57,165\nWest,56.15,10.2,23\nEast,55.4,10.39,20\nHarbour,57.04,9.92,9\nBridge,55.56,9.74,7';
  const f=draw(text,'places');
  const dots=f.items.filter(t=>t.role==='place-dot');
  assert.equal(dots.length,6);
  assert.ok(Math.max(...dots.map(d=>d.x))-Math.min(...dots.map(d=>d.x))>180);
  for(const a of dots) for(const b of dots){
    if(a!==b) assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r);
  }
  assert.equal(f.items.filter(i=>i.role==='place-name').length,6);
  assert.ok(f.items.some(i=>i.label?.includes('coast')));
});

test('ordered groups use columns and preserve spelling',()=>{
  for(const [heading,labels] of [
    ['Grade',['-3','00','02','4','7','10','12']],['Class',['1','2','3']],
    ['Age',['0–9','10–19','20+']],['Size',['S','M','L','XL','XXL']],
    ['Weekday',['Monday','Wednesday','Friday']],['Month',['Jan','Feb','Mar']],
    ['School year',['2021/22','2022/23','2023/24']]
  ]){
    const text=heading+',Count\n'+labels.map((n,i)=>n+','+(i%3+1)).join('\n');
    assert.equal(selected(text),'vertical',heading);
    assert.deepEqual(draw(text,'vertical').data.series.map(s=>s.name),labels);
    const bars=draw(text,'bars').items.filter(i=>i.role==='name').sort((a,b)=>a.y-b.y);
    assert.deepEqual(bars.map(i=>i.label),labels);
  }
});

test('anonymous measurements favour a distribution',()=>{
  const rows=Array.from({length:140},(_,i)=>'Worker '+(i+1)+','+(18000+i*35));
  assert.equal(selected('Person,Monthly pay\n'+rows.join('\n')),'distribution');
});

test('season positions stay ordinal including gaps and first place at the top',()=>{
  const text='Season,Red,Blue,Green\n2019,4,1,2\n2020,3,2,1\n2021,1,3,9';
  assert.equal(selected(text),'rank');
  const f=draw(text,'rank');
  const rows=f.items.filter(t=>t.role==='rank').sort((a,b)=>a.record[0]-b.record[0]);
  assert.deepEqual(f.data.series.map(s=>s.values.at(-1)),[1,3,9]);
  assert.ok(rows[0].y<rows[1].y&&rows[1].y<rows[2].y&&rows[2].y<=f.bottom);
});

test('town names include both national and regional cities',()=>{
  for(const names of [['Paris','Istanbul','Reykjavik','Prague'],['Copenhagen','Aarhus','Odense','Aalborg','Esbjerg','Randers','Horsens','Kolding','Vejle','Roskilde']]){
    assert.equal(selected('City,Count\n'+names.map((n,i)=>n+','+(3+i)).join('\n')),'places');
  }
});
