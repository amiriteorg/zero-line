import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';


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
