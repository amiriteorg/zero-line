import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moreProject} from '../src/gallery/more.js';
import {prepare,frame} from '../src/motion/frame.js';
import {readProject} from '../src/project.js';

const marks={storms:['thread','equator'],income:['trail','watermark'],seats:['majority','seat'],ice:['minimum','cycle'],power:['route','arrowhead'],daylight:['peak','hairline']};
const names={ice:['2012','3.34'],power:['Italy','Switzerland','France'],income:['Central African Republic'],daylight:['20.47'],storms:['Equator'],seats:['717','Majority 359']};
for(const [id,roles] of Object.entries(marks)){
  test(id+' reopens with its headline evidence',()=>{
    const p=moreProject(id,readFileSync('examples/seven/'+id+'.csv','utf8'),false);
    assert.deepEqual(p.table.errors,[]);
    const plan=prepare(readProject(JSON.stringify(p)));
    assert.ok(plan);
    for(const width of [390,1280,1440]){
      const f=frame(plan,width,550,{story:true,still:true});
      const words=f.items.filter(t=>t.type==='text').map(t=>t.label).join(' ');
      for(const role of roles) assert.ok(f.items.some(t=>t.role===role),role);
      for(const s of names[id]) assert.ok(words.includes(s),width+' '+s+' in '+words.slice(-400));
      if(id==='seats') assert.equal(f.items.filter(t=>t.role==='seat').length,717);
    }
  });
}

test('the exceptional observation pair stays visible at the end, and seats have air between them',()=>{
  const scene=id=>frame(prepare(moreProject(id,readFileSync('examples/seven/'+id+'.csv','utf8'),false)),390,480,{story:true,still:true});
  const seats=scene('seats').items.filter(t=>t.role==='seat');
  for(const [i,t] of seats.entries()){
    for(const other of seats.slice(i+1)) assert.ok(Math.hypot(t.x-other.x,t.y-other.y)>t.r+other.r,'touching seats');
  }
  const scatter=scene('income');
  assert.equal(scatter.items.filter(t=>t.role==='year-dot').length,2);
  assert.ok(scatter.items.some(t=>t.label==='2022 · 18.82'));
  assert.ok(scatter.items.some(t=>t.label==='2023 · 57.41'));
});

test('electricity flows travel to the destination while the map stays in place',()=>{
  const plan=prepare(moreProject('power',readFileSync('examples/seven/power.csv','utf8'),false));
  const route=grow=>frame(plan,1280,550,{story:true,still:true,grow}).items.find(t=>t.role==='route').points;
  const half=route(.5),whole=route(1);
  assert.deepEqual(half[0],whole[0]);
  assert.ok(half.length<whole.length);
});
