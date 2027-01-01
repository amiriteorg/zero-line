import {width} from '../src/motion/scene.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import tables from './tables/seventh.json' with {type:'json'};

for(const w of [320,350,390,600,900,1440]){
  test('Folketing party names stand outside the chamber at '+w,()=>{
    const plan=prepare({table:parseTable(tables.folketing),options:{kind:'seats'}});
    const {items}=frame(plan,w,680,{still:true});
    const seats=items.filter(t=>t.role==='seat');
    const names=items.filter(t=>t.role==='party');
    assert.ok(names.length>=3);
    const boxes=[];
    for(const t of names){
      const left=t.x-3,right=t.x+width(t.label,t.size)+3;
      assert.ok(left>=0&&right<=w&&t.y>=t.size);
      for(const dot of seats){
        assert.ok(dot.x+dot.r<left||dot.x-dot.r>right||Math.abs(dot.y-t.y)>dot.r+t.size*.65,t.label);
      }
      for(const b of boxes) assert.ok(b.right<left||b.left>right||Math.abs(b.y-t.y)>t.size+2,t.label);
      boxes.push({left,right,y:t.y});
    }
  });
}
