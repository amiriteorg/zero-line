import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {suggestion} from '../src/suggest.js';
import {draft} from '../src/descriptions.js';

const project=(text,kind)=>({table:parseTable(text),options:{kind}});
const draw=p=>frame(prepare(p),390,580,{still:true});
test('pie and ring require a small whole and are never suggested first',()=>{
  for(const kind of ['pie','ring']){
    const p=project('Group,Share\nBlue,35%\nGold,65%',kind);
    assert.ok(prepare(p));
    assert.notEqual(suggestion(p.table)[0],kind);
    assert.equal(draw(p).items.filter(t=>t.role==='slice').length,2);
    for(const rows of ['A,90\nB,9','A,110\nB,-10','A,40\nB,10\nC,10\nD,10\nE,10\nF,10\nG,10']){
      assert.equal(prepare(project('Part,Share\n'+rows,kind)),undefined);
    }
  }
});
test('exactly 717 members in input order and a majority of 359',()=>{
  const counts=[183,135,85,84,78,53,45,29,25];
  const p=project('Group,Seats\n'+counts.map((v,i)=>'Party '+i+','+v).join('\n'),'seats');
  assert.equal(suggestion(p.table)[0],'seats');
  const f=draw(p);
  const dots=f.items.filter(t=>t.role==='seat');
  assert.deepEqual(dots.map(t=>t.record[0]),counts.flatMap((v,i)=>Array(v).fill(i)));
  assert.equal(new Set(dots.map(p=>[p.x,p.y].join())).size,717);
  assert.ok(f.items.some(t=>t.role==='majority'));
  assert.ok(f.items.some(t=>t.label?.includes('359')));
});
test('calendar rings and hourly bars retain zero for signed data',()=>{
  for(const [kind,n] of [['cycle',12],['radial',24],['radial',12]]){
    const p=project((n===12?'Month':'Hour')+',2024'+(kind==='cycle'?',2025':'')+'\n'+Array.from({length:n},(_,i)=>
      [i+(n===12),i-6,...(kind==='cycle'?[10-i]:[])].join(',')).join('\n'),kind);
    const f=draw(p);
    assert.equal(f.items.filter(t=>t.role===kind).length,kind==='cycle'?2:n);
    assert.ok(f.items.some(t=>t.role==='zero-ring'));
    assert.match(draft(p),/distance|radius/i);
  }
});
