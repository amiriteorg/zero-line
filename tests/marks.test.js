import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseTable} from '../src/data.js';
import {draw} from '../src/draw.js';
import {tags} from '../scripts/proof/tools.mjs';
import {simulate,contrast} from '../src/audit.js';

test('named energy sources keep distinct colours in each view and each simulation',()=>{
  for(const dark of [true,false]){
    const named=new Map();
    for(const [sample,kind] of [['mix-2025','stacked'],['denmark-by-source','columns'],['denmark-by-source','lines']]){
      const table=parseTable(readFileSync('examples/'+sample+'.csv','utf8'));
      const svg=draw({table,options:{kind}},600,dark);
      const colors=kind==='lines'?tags(svg,'polyline','series').map(t=>t.stroke):tags(svg,'rect','bar').map(t=>t.fill);
      for(const [i,c] of table.columns.slice(1).entries()){
        if(named.has(c.name)) assert.equal(colors[i],named.get(c.name),c.name);
        named.set(c.name,colors[i]);
      }
    }
    const colors=[...named.values()];
    for(const [i,a] of colors.entries()){
      assert.ok(contrast(a,dark?'#171b21':'#ffffff')>=3);
      for(const b of colors.slice(0,i)) for(const mode of [true,false]){
        const x=simulate(a,mode),y=simulate(b,mode);
        assert.ok(Math.hypot(...x.map((v,j)=>v-y[j]))>=35,a+' vs '+b);
      }
    }
  }
});
test('negative labels sit outside the negative end',()=>{
  const table=parseTable('City,Change\nHill,-12.75\nPark,8');
  for(const w of [320,600,900]){
    const svg=draw({table,options:{kind:'bars'}},w);
    const label=tags(svg,'text','amount')[1];
    assert.equal(label['text-anchor'],'end');
    assert.ok(+label.x<+tags(svg,'rect','bar')[1].x);
  }
});
