import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {suggestion} from '../src/suggest.js';
import {prepare,frame} from '../src/motion/frame.js';
import {draw} from '../src/draw.js';
import {timeTables} from '../scripts/proof/time-tables.mjs';

for(const [name,text] of Object.entries(timeTables)){
  test(name+' keeps time as the independent variable',()=>{
    const expected=['weather','margins','wideWeather'].includes(name)?'small':name==='wideYears'?'arrows':'lines';
    assert.equal(suggestion(parseTable(text))[0],expected);
  });
}

for(const name of ['rainfall','population','accounts','weather','margins','dates','wideWeather']){
  test(name+' gives each small multiple its own labelled scale',()=>{
    const table=parseTable(timeTables[name]);
    const plan=prepare({table,options:{kind:'small',percent:name==='margins'}});
    for(const w of [320,600,900]){
      const f=frame(plan,w,680,{still:true});
      const text=f.items.filter(t=>t.type==='text').map(t=>t.label).join(' ');
      assert.match(text,/each on its own scale/i);
      const axes=f.items.filter(t=>t.role==='axis');
      assert.ok(axes.length>=4);
      assert.equal(new Set(f.items.filter(t=>t.role==='series').map(t=>t.record[0])).size,2);
      if(name==='weather'||name==='wideWeather'){
        assert.match(text,/Temperature \(°C\)/);
        assert.match(text,/Rain \(mm\)/);
      }
      if(name==='margins'){
        assert.match(text,/Turnover \(kr\.\)/);
        assert.match(text,/Margin \(%\)/);
        assert.match(text,/600 kr\./);
        assert.match(text,/8%/);
      }
    }
  });
}

test('fixed print layout keeps unit labels and both vertical scales',()=>{
  const svg=draw({table:parseTable(timeTables.margins),options:{kind:'small',percent:true}},600);
  assert.match(svg,/each on its own scale/i);
  assert.match(svg,/Turnover \(kr\.\)/);
  assert.match(svg,/Margin \(%\)/);
  assert.equal((svg.match(/class="ytick"/g)||[]).length,4);
});

test('comparable series keep their shared scale',()=>{
  const table=parseTable('Year,North,South\n2024,10,1\n2025,20,2');
  const f=frame(prepare({table,options:{kind:'small'}}),900,600);
  assert.ok(!f.items.some(t=>/own scale/i.test(t.label)));
});

test('units written in cells survive as distinct measurements',()=>{
  const text='Month,Temperature,Rain\nJanuary,-4 °C,40 mm\nFebruary,2 °C,80 mm';
  const table=parseTable(text);
  assert.deepEqual(table.rows,[['January',-4,0.04],['February',2,0.08]]);
  assert.equal(suggestion(table)[0],'small');
  const f=frame(prepare({table,options:{kind:'small'}}),390,844);
  assert.deepEqual(f.items.filter(t=>t.role==='name').map(t=>t.label),['Temperature (°C)','Rain (m)']);
});

test('year rows take precedence when the series names are also years',()=>{
  const table=parseTable('Year,2021,2022\n2023,9000,1\n2024,7000,2');
  assert.equal(suggestion(table)[0],'lines');
  assert.match(draw({table,options:{kind:'small'}}),/each on its own scale/i);
});

test('the full population number fits beside the line at 320 pixels',()=>{
  const table=parseTable(timeTables.population);
  const f=frame(prepare({table,options:{kind:'lines'}}),320,680,{still:true});
  const amount=f.items.find(t=>t.role==='value');
  assert.equal(amount.label,'1,463,865,525');
  assert.ok(amount.x+amount.label.length*amount.size*0.6<=320-f.pad);
  assert.deepEqual(f.items.filter(t=>t.role==='tick').map(t=>t.label),['2023','2024','2025']);
});
