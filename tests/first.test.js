import assert from 'node:assert/strict';
import test from 'node:test';
import {parseTable} from '../src/data.js';
import {suggestion} from '../src/suggest.js';
import {choices} from '../src/motion/data.js';
import {fixtures} from './tables/fixtures.js';

const cases=fixtures();
assert.equal(cases.length,65);
const extra=fixtures('seventh.txt');
assert.equal(extra.length,12);
for(const {name,text,kind,reason} of [...cases,...extra]){
  test(name+' → '+kind+' · '+reason,()=>{
    if(kind==='refuse'){
      assert.throws(()=>parseTable(text),/empty|not a table/);
      return;
    }
    const table=parseTable(text);
    assert.equal(suggestion(table)[0],kind);
    if(name==='plain/change') assert.ok(!choices(table).includes('waterfall'));
  });
}

test('do not offer to accumulate non-additive measures even if the last number happens to match',()=>{
  for(const label of ['Change (%)','Rate','Percentage','Average income','Mean cost','GDP per person',
    'Change in index','Index points','Temperature','Degrees Celsius','Reading (°F)','Change (km/h)','Share','Ratio']){
    const table=parseTable('Step,'+label+'\nOpening,10\nLoss,-2\nClosing,8');
    assert.ok(!choices(table).includes('waterfall'),label);
  }
  assert.ok(!choices(parseTable('Step,Change\nA,10%\nB,-2%\nC,8%')).includes('waterfall'));
});
test('a change column alone does not establish a running balance',()=>{
  const first=text=>suggestion(parseTable(text))[0];
  assert.equal(first('Item,Change\nRent,500\nInsurance,-20\nPower,80'),'bars');
  assert.equal(first('Item,Change\nRent,500\nInsurance,-20\nTotal cost,480'),'waterfall');
  assert.equal(first('Item,Cost\nRent,500\nInsurance,500\nPower,80'),'bars');
});
test('separate a small named sample from repeated measurements and anonymous IDs',()=>{
  const first=labels=>suggestion(parseTable('Sample,Weight\n'+labels.map((s,i)=>s+','+(i+1)).join('\n')))[0];
  assert.equal(first(['Apple','Melon','Grape']),'bars');
  assert.equal(first(['Worker 12','Worker 16','Worker 23']),'distribution');
  assert.equal(first(['12','16','23']),'distribution');
  assert.equal(first(Array.from({length:20},(_,i)=>'Sample '+String.fromCharCode(i+65))),'distribution');
});
