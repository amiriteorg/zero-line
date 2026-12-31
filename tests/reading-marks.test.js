import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {documentPDF,fontBytes} from '../src/pdf.js';
import {stories} from '../scripts/proof/story-examples.mjs';

const table=parseTable(stories[0].steps[0].data);
const plan=prepare({table,options:{kind:'lines'},title:'Wind'});
test('moving and still names follow the selected observation without drawing invented years',()=>{
  for(const w of [320,390,1280]) for(const still of [false,true]) for(const time of [0,4.5,14,24,25]){
    const f=frame(plan,w,720,{time,still});
    const names=f.items.filter(t=>t.role==='name');
    assert.equal(names.length,3);
    const dots=f.items.filter(t=>t.type==='dot'&&t.r===4.7);
    const x=dots[0].x;
    assert.ok(names.every(n=>n.x>x&&n.x<=x+18),[w,still,time,x,names[0].x].join());
    // At 2024 the genuine continuation to 2025 is itself a two-point path.
    const extra=f.items.filter(t=>t.type==='path'&&t.points.length===2&&t.stroke===f.c.blue&&t.points[0][1]<=f.bottom&&t.points[1][0]>x+5&&t.role!=='series');
    const actual=f.targets.find(t=>t.index===0&&t.time===25);
    assert.deepEqual(extra.map(t=>t.points),time===24?[[[x,dots[0].y],[actual.x,actual.y]]]:[]);
  }
});
test('short names leave the remaining width for observations',()=>{
  for(const story of [false,true]){
    const f=frame(plan,1280,720,{story,still:true});
    const grid=f.items.find(t=>t.role==='grid');
    assert.ok(f.w-f.pad-grid.points.at(-1)[0]<80);
    assert.ok(!f.items.some(t=>t.type==='path'&&t.points.length===2&&t.points[0][1]===f.bottom&&t.points[1][0]>f.right));
  }
});
test('each column has one solid interior',()=>{
  for(const [i,kind] of [[1,'vertical'],[2,'clusters']]){
    const table=parseTable(stories[1].steps[i].data);
    const f=frame(prepare({table,options:{kind}}),390,500,{story:true,still:true});
    for(const bar of f.items.filter(t=>t.role==='column'&&t.height>0)){
      assert.equal(bar.opacity,1);
      const inside=([x,y])=>x>bar.x&&x<bar.x+bar.width&&y>=bar.y&&y<=bar.y+bar.height;
      assert.ok(!f.items.some(t=>t.type==='path'&&t.points.every(inside)));
    }
  }
});

test('carbon intensity units keep their subscript in the PDF text mapping',()=>{
  const text=fontBytes('CO₂');
  const hex=parseInt(text.slice(3),8).toString(16);
  const bytes=documentPDF('BT ('+text+') Tj ET',300,200,false);
  assert.ok(bytes.includes('<'+hex+'> <2082>'));
});
