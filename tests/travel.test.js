import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {sequence} from '../src/film/sequence.js';

function step(kind,raw){
  return {title:'Compare the places',source:'Study',table:parseTable(raw),options:{kind}};
}
const first=step('scatter','Country,X,Y\nA,2,4\nB,4,8\nC,8,2\nD,3,1');
const last=step('bars','Country,Y\nC,70\nB,50\nA,30\nE,20');
const flights=f=>f.items.filter(t=>t.role==='flight');
test('the same country travels to its own bar even after sorting, others fade',()=>{
  const film=sequence([first,last],1080,1920);
  const a=film.picture(0),b=film.picture(film.frames-1);
  const middle=film.picture(75);
  const moving=flights(middle);
  assert.deepEqual(moving.map(m=>m.name).sort(),['A','B','C']);
  assert.ok(!middle.items.some(t=>t.type==='text'&&t.opacity!==0));
  for(const name of ['A','B','C']){
    const find=(frame,role)=>frame.items.find(t=>t.role===role&&frame.data.series[t.record[0]].name===name);
    const start=find(a,'bubble');
    const end=find(b,'bars');
    const m=moving.find(t=>t.name===name);
    const x=(m.x-start.x)/(end.x+end.width-start.x);
    const y=(m.y-start.y)/(end.y+end.height/2-start.y);
    assert.ok(x>.25&&x<.75&&Math.abs(x-y)<1e-6,[name,x,y].join());
  }
  for(let n=64;n<=86;n++){
    const f=film.picture(n);
    assert.ok(!f.items.some(t=>['value','axis','name','tick'].includes(t.role)&&t.opacity!==0));
    assert.deepEqual(flights(f),flights(film.picture(n)));
  }
  assert.equal(flights(film.picture(61)).length,0);
  assert.equal(flights(film.picture(89)).length,0);
});
test('a different role and an ambiguous name do not get a partner',()=>{
  const sameSpelling=step('bars','Party,Y\nA,1\nB,3');
  assert.equal(flights(sequence([first,sameSpelling],1080,1920).picture(75)).length,0);
  const repeats=step('bars','Country,Y\nA,1\nA,2\nB,3');
  assert.deepEqual(flights(sequence([first,repeats],1080,1920).picture(75)).map(t=>t.name),['B']);
});
test('all 200 marks fit a phone story and survive the passage',()=>{
  const rows=Array.from({length:200},(_,i)=>'Area '+i+','+(i+1)+','+(i%17+1));
  const table=['Area,X,Y',...rows].join('\n');
  const film=sequence([step('scatter',table),step('bars',table)],1080,1920);
  assert.equal(flights(film.picture(75)).length,200);
});
