import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {readProject} from '../src/project.js';
test('wrong nested chart settings or table metadata are rejected with a sentence',()=>{
  for(const change of [p=>p.options.kind='bad',p=>p.options.numbers='bad',p=>p.table.columns[0].type='bad',p=>p.table.locale='bad',p=>p.table.rows[0][1]='bad',
    p=>p.options.focus='bad',p=>p.options.percent='false',p=>p.options.anchor=-1,
    p=>p.table.columns[1].digits=-5,p=>p.table.numbers='bad',p=>p.options.band=[0,5]]){
    const original='Name,A\nB,1';
    const project={format:'zero-line',version:1,original,table:parseTable(original),title:'Title',subtitle:'',source:'',corrections:[],options:{kind:'bars'}};
    change(project);
    assert.throws(()=>readProject(JSON.stringify(project)),/project.*\./i);
  }
});
