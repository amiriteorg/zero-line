import test from 'node:test';
import assert from 'node:assert/strict';
import {unitCases} from '../scripts/proof/unit-cases.mjs';
import {namedUnit} from '../src/unit-names.js';
import {parseTable} from '../src/data.js';
import {scalePolicy,suggestion} from '../src/suggest.js';
import {measures} from '../src/numbers.js';

for(const [language,cases] of Object.entries(unitCases)){
  test('only known units in names, '+language,()=>{
    for(const [name,expected] of cases){
      assert.equal(namedUnit(name),expected,name);
      const table=parseTable('Name;2020;2024\n'+name+';31;45\nOther;40;29');
      assert.deepEqual(scalePolicy(table).symbols,[expected,''],name);
      assert.equal(suggestion(table)[0],'arrows',name);
    }
  });
}

test('the cells override even a plausible label',()=>{
  for(const [suffix,unit] of [[' %','%'],[' kr.','kr.'],[' mm','m']]){
    const table=parseTable('Name;2020;2024\nTotal (mg);31'+suffix+';45'+suffix+'\nOther;40'+suffix+';29'+suffix);
    assert.deepEqual(scalePolicy(table).symbols,[unit,unit]);
  }
});

test('one unknown does not imply mixed units, two distinct known units do',()=>{
  const text='Name;2020;2024\nHours, hours;3;5\nOther;4;2\nTemps, heures;2;3';
  assert.equal(suggestion(parseTable(text))[0],'arrows');
  assert.equal(suggestion(parseTable(text.replace('heures','days')))[0],'small');
});

test('a labelled percentage and an unlabelled count use separate column groups',()=>{
  const table=parseTable('Year;Medlemmer;Andel (%)\n2023;250;10\n2024;200;8');
  for(const [measureType,field] of [['percent','Andel (%)'],['number','Medlemmer']]){
    const options={kind:'lines',measureType};
    assert.deepEqual(measures({table,options}).lines.map(c=>c.name),[field]);
  }
});
