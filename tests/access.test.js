import test from 'node:test';
import assert from 'node:assert/strict';
import {palette} from '../src/layout.js';
import {simulate,contrast} from '../src/audit.js';
for(const dark of [false,true]) test('nine readable colours in '+(dark?'dark':'light')+' mode',()=>{
  const colors=palette(dark);
  assert.equal(colors.length,9);
  for(const [i,c] of colors.entries()){
    assert.ok(contrast(c,dark?'#171b21':'#ffffff')>=4.5,c);
    assert.ok(contrast(c,dark?'#0b0b0d':'#fbf9f4')>=4.5,c);
    for(const green of [true,false]){
      for(const d of colors.slice(0,i)){
        const x=simulate(c,green),y=simulate(d,green);
        assert.ok(Math.hypot(...x.map((v,j)=>v-y[j]))>=35,c+' vs '+d);
      }
    }
  }
});
