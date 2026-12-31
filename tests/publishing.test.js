import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {editions} from '../scripts/proof/editions.mjs';

test('phone grid lines leave each name above an arrow unobstructed',()=>{
  const text='Svar;2021;2025\nJeg cykler på arbejde, også når det regner;41,5 %;47,2 %\nJeg tager bussen eller toget;22,0 %;19,4 %';
  const plan=prepare({table:parseTable(text),options:{kind:'arrows'}});
  for(const w of [320,390]){
    const f=frame(plan,w,844);
    const names=f.items.filter(t=>t.role==='name');
    const grid=f.items.filter(t=>t.role==='grid');
    assert.ok(grid.length>=2&&names.length>=2);
    for(const name of names){
      assert.ok(grid.every(g=>g.points[0][1]>name.y+name.size/2||g.points[1][1]<name.y-name.size/2),name.label);
    }
  }
});

test('European land fills the available plot and more countries are labelled',()=>{
  const plan=prepare(editions.find(p=>p.options.kind==='map'));
  for(const [w,h,count] of [[390,844,9],[1280,800,19]]){
    const f=frame(plan,w,h);
    const shapes=f.items.filter(t=>t.role==='region');
    const dots=shapes.flatMap(s=>s.rings.flat());
    const measure=i=>Math.max(...dots.map(p=>p[i]))-Math.min(...dots.map(p=>p[i]));
    const names=f.items.filter(t=>t.role==='place').map(t=>t.label);
    assert.ok(measure(0)>(w===390?330:650),w+' px, land width '+measure(0));
    assert.ok(measure(1)>(w===390?325:505),w+' px, land height '+measure(1));
    assert.ok(names.length>count,w+' px, '+names.length+' labels');
    assert.ok(shapes.every(s=>s.rings.flat().every(p=>p.every(Number.isFinite))));
  }
});

test('static frames give control space back to the plot and retain the selected year',()=>{
  for(const project of editions){
    const plan=prepare(project);
    for(const [w,h] of [[390,844],[1280,800]]){
      const time=Math.floor((plan.data.years.length-1)/2);
      const live=frame(plan,w,h,{time});
      const still=frame(plan,w,h,{time,still:true});
      const kind=project.options.kind;
      assert.deepEqual(still.controls,[],kind);
      if(live.end){
        assert.ok(still.items.some(t=>t.role==='year'&&t.label===String(plan.data.years[time])),kind);
        if(['climb','lines','area','zero','stream'].includes(kind)) assert.ok(still.bottom>live.bottom,kind);
      }
    }
  }
});
