import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {suggestion,scalePolicy} from '../src/suggest.js';
import {prepare,frame} from '../src/motion/frame.js';

const kind=text=>suggestion(parseTable(text))[0];

test('a group heading does not turn unrelated rows into an ordered series',()=>{
  const text='Age,2020,2025\nWomen (16-24),41,44\nMen (16-24),39,40\nWomen (25-54),78,80\nMen (25-54),84,85';
  const table=parseTable(text);
  assert.equal(suggestion(table)[0],'arrows');
  const plan=prepare({table,options:{kind:'arrows'}});
  assert.deepEqual(plan.data.years,[2020,2025]);
  const marks=frame(plan,390,680,{still:true}).items.filter(t=>t.role==='arrows');
  assert.equal(marks.length,4);
  for(const rows of ['25-54,8,7\n16-24,4,6','16-24,8,7\n16-24,4,6','18,8,7\n12,4,6']){
    assert.equal(kind('Age,2020,2025\n'+rows),'arrows');
  }
});

test('one rising order of age bands or sizes can be joined',()=>{
  for(const [name,labels] of [
    ['Age',['0–15','16–24','25–54','55+']],['Alder',['5','10','15']],
    ['Size',['10','20','30']],['Size',['S','M','L','XL']],['Quarter',['Q1','Q2','Q4']]
  ]){
    const text=name+',2020,2025\n'+labels.map(s=>s+',10,12').join('\n');
    assert.equal(kind(text),'lines',text);
  }
});

test('a column with money and a column without it need different scales',()=>{
  const names='Company,Turnover (DKK million),Employees\nA,41,44\nB,39,40';
  assert.equal(kind(names),'scatter');
  assert.equal(kind(names.replace('Company','Year').replace('A,','2020,').replace('B,','2025,')),'small');
  assert.equal(kind('Company,Shop (DKK),Web (DKK)\nA,41,44\nB,39,40'),'grouped');
  const wide=parseTable('Company,2020,2025\nShop (DKK),41,44\nWeb,39,40');
  assert.equal(scalePolicy(wide).units,false);
  assert.equal(suggestion(wide)[0],'arrows');
});
