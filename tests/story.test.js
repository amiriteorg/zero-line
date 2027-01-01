import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {readProject} from '../src/project.js';
import {steps,addStep,selectStep,moveStep,removeStep} from '../src/story/steps.js';

function example(){
  const original='Year,Wind\n2020,15\n2025,25';
  return {format:'zero-line',version:1,original,table:parseTable(original),title:'Wind',source:'Study',
    subtitle:'kWh',sentence:'Wind rose.',corrections:[],options:{kind:'lines',live:true}};
}

test('steps own their edits, survive reopening and can be reordered or removed',()=>{
  const one=example();
  const two=addStep(one);
  two.table.rawRows[0][1]='17';
  two.table.rows[0][1]=17;
  two.title='Solar';
  two.sentence='A second thought.';
  two.options.kind='bars';
  two.moment={year:2020,mode:0};
  const copy=readProject(JSON.stringify(two));
  const first=selectStep(copy,0);
  assert.deepEqual(steps(first)[0],one);
  assert.equal(steps(first)[1].moment.year,2020);
  const moved=moveStep(first,1);
  assert.deepEqual(steps(moved).map(p=>p.title),['Solar','Wind']);
  const only=removeStep(moved);
  assert.equal(only.story,undefined);
  assert.equal(only.title,'Solar');
  assert.equal(only.options.kind,'bars');
});

test('reject invalid, nested and stale data in the other steps before opening',()=>{
  for(const damage of [
    p=>p.story.steps[0].table.rows[0][1]=42,
    p=>p.story.index=77,
    p=>p.story.steps[0].story={steps:[],index:0},
    p=>p.story.steps[0].sentence=27,
    p=>p.story.steps[0].moment={year:'today',mode:1}
  ]){
    const p=addStep(example());
    damage(p);
    assert.throws(()=>readProject(JSON.stringify(p)));
  }
});

test('a shrinking story chart never labels a partial bar as a finished measurement',()=>{
  const chart=example();
  chart.options.kind='bars';
  const plan=prepare(chart);
  for(const grow of [0,.25,.5,.75,1]){
    const f=frame(plan,390,540,{still:true,story:true,time:0,grow});
    const numbers=f.items.filter(t=>t.type==='text'&&t.opacity!==0);
    if(grow<1) assert.deepEqual(numbers,[]);
    else assert.ok(numbers.some(t=>t.label==='15'));
  }
});

test('a long story table includes its last row without pagination',()=>{
  const table=parseTable(['City,Count',...Array.from({length:80},(_,i)=>'Place '+i+','+i)].join('\n'));
  const plan=prepare({...example(),table,options:{kind:'table'}});
  const f=frame(plan,390,500,{still:true,story:true});
  assert.equal(f.items.filter(t=>t.role==='name').length,80);
  assert.ok(f.h>80*36);
  assert.equal(f.pages,undefined);
});
