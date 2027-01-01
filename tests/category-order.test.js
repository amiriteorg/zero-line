import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {draw} from '../src/draw.js';

const project=(kind,name,barOrder)=>({
  options:{kind,barOrder},
  table:parseTable('Party,Vote\nA,70%\n'+name+',20.1%\nB,9.9%')
});
for(const kind of ['bars','ring','pie','vertical']){
  test(kind+' puts remainder last unless the writer chooses the order',()=>{
    for(const name of ['Other','Others','Andre','Rest','Remaining','Øvrige','Other parties','Other renewables']){
      for(const barOrder of [undefined,'input','ascending','descending']){
        const plan=prepare(project(kind,name,barOrder));
        const f=frame(plan,600,680,{still:true});
        const grouped=name!=='Other renewables'&&!barOrder;
        const expected=grouped?['A','B',name]:barOrder==='ascending'?['B',name,'A']:['A',name,'B'];
        const marks=f.items.filter(t=>t.role==='name');
        if(kind==='bars') marks.sort((a,b)=>a.y-b.y);
        if(kind==='vertical') marks.sort((a,b)=>a.x-b.x);
        if(kind==='pie'||kind==='ring'){
          const slices=f.items.filter(t=>t.role==='slice');
          assert.deepEqual(slices.map(t=>plan.data.series[t.record[0]].name),expected);
        }
        assert.deepEqual(marks.map(t=>t.label),expected);
      }
    }
  });
}

test('bar SVG and moving ranks keep the remainder below the named rows',()=>{
  const svg=draw(project('bars','Other'));
  assert.deepEqual([...svg.matchAll(/class="category"[^>]*>([^<]+)/g)].map(t=>t[1]),['A','B','Other']);
  const table=parseTable('Year,A,Other,B\n2024,20,10,5\n2025,20,30,5');
  for(const time of [0,.48,.5,.52,1]){
    const f=frame(prepare({options:{kind:'bars'},table}),600,580,{time});
    const names=f.items.filter(t=>t.role==='name').sort((a,b)=>a.y-b.y);
    assert.deepEqual(names.map(t=>t.label),['A','B','Other']);
  }
});
