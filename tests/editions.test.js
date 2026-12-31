import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {vector} from '../src/motion/svg.js';
import {tags} from '../scripts/proof/tools.mjs';
import {editions} from '../scripts/proof/editions.mjs';

const planFor=(csv,kind,options={})=>prepare({title:'Measurements',table:parseTable(csv),options:{kind,...options}});
const drawing=(plan,time)=>vector(frame(plan,390,844,{time}));

test('published geometry is finite and stable for every kind, orientation and theme',()=>{
  for(const project of editions){
    const plan=prepare(project);
    for(const [w,h] of [[390,844],[1280,800]]){
      for(const night of [true,false]){
        const draw=()=>vector(frame(plan,w,h,{night,time:.5}));
        const svg=draw();
        assert.ok(!/NaN|Infinity|undefined/.test(svg),project.options.kind);
        assert.equal(draw()===svg,true);
      }
    }
  }
});

test('each bar keeps its identity as two series exchange places',()=>{
  const plan=planFor('Year,North,South\n2019,10,20\n2020,20,10','bars');
  const at=t=>tags(drawing(plan,t),'rect','bars').sort((a,b)=>a['data-record'].localeCompare(b['data-record']));
  const [a,b]=at(0);
  const [c,d]=at(1);
  assert.ok(+a.y>+b.y&&+c.y<+d.y);
  assert.equal(+a.width*2,+b.width);
  assert.equal(+d.width*2,+c.width);
  assert.ok(Math.abs(at(.499)[0].y-at(.501)[0].y)<1);
  for(let j=0;j<=100;j++){
    const [p,q]=at(j/100);
    assert.equal(p.x,q.x);
    assert.ok(Math.abs(p.width/a.width-(1+j/100))<.001);
  }
});

test('all 26 years fit in a single stack plot and every part is accounted for',()=>{
  const plan=prepare(editions.find(e=>e.options.kind==='columns'));
  for(const j of [0,12,25]){
    const rects=tags(drawing(plan,j),'rect','column');
    assert.equal(rects.length,(j+1)*8);
    assert.equal(new Set(rects.map(r=>r.x)).size,j+1);
    const scale=+rects[0].height/4.24;
    for(const rect of rects){
      const [row,col]=JSON.parse(rect['data-record']);
      assert.ok(Math.abs(rect.height/scale-plan.project.table.rows[row][col+1])<.005);
    }
  }
});

test('annual scatter preserves a missing year and moves a trail with each named item',()=>{
  const plan=planFor('Name,Year,X,Y,Area\nEast,2022,1,2,1\nWest,2022,4,8,4\nEast,2023,2,3,1\nEast,2024,4,6,1\nWest,2024,5,9,4','scatter');
  const points=t=>tags(drawing(plan,t),'circle','bubble');
  assert.equal(points(0).length,2);
  assert.equal(points(1).length,1);
  assert.equal(points(2).length,2);
  assert.ok(tags(drawing(plan,2),'path').some(p=>p.d.split('L').length===3&&p.fill==='none'));
});

test('negative bars begin at the same zero as positive bars',()=>{
  const plan=planFor('Town,Change\nYork,-10\nLeeds,20','bars');
  const [a,b]=tags(drawing(plan,0),'rect','bars').sort((p,q)=>p.x-q.x);
  assert.ok(Math.abs(+a.x+ +a.width-b.x)<.001);
  assert.ok(Math.abs(a.width*2-b.width)<.001);
});

test('a chosen energy source stays prominent after the pointer leaves a stack',()=>{
  const base=editions.find(p=>p.options.kind==='stacked');
  const project={...base,options:{...base.options,stackFocus:3}};
  for(const night of [true,false]){
    const svg=vector(frame(prepare(project),390,844,{night}));
    const parts=tags(svg,'rect','column');
    const chosen=r=>JSON.parse(r['data-record'])[1]===2;
    const hydro=parts.filter(chosen);
    assert.equal(hydro.length,8);
    assert.ok(hydro.every(r=>r.fill===(night?'#2bc5ae':'#007e73')));
    assert.ok(parts.filter(r=>!chosen(r)).every(r=>+r.opacity<+hydro[0].opacity));
  }
});

test('years down the first column give comparisons a time control and original endpoints',()=>{
  const text='Year,North,West\n2020,10,20\n2021,15,21\n2022,30,27';
  for(const kind of ['arrows','dots','grouped']){
    const plan=planFor(text,kind);
    const middle=drawing(plan,1);
    assert.deepEqual(tags(middle,'text','year').map(t=>t.text),['2021']);
    assert.deepEqual(tags(middle,'text','value').map(t=>t.text).sort(),['15','21']);
    assert.deepEqual(tags(drawing(plan,2),'text','value').map(t=>t.text).sort(),['27','30']);
  }
});

test('year headings are time steps, never segments in a stacked total',()=>{
  const text='Place,2020,2021,2022\nNorth,10,15,30\nWest,20,21,27';
  for(const kind of ['columns','stacked','clusters']){
    const plan=planFor(text,kind);
    const middle=drawing(plan,1);
    assert.equal(tags(middle,'rect','column').length,4);
    assert.deepEqual(tags(middle,'text','year').map(t=>t.text),['2021']);
    assert.equal(tags(drawing(plan,2),'rect','column').length,6);
    assert.ok(tags(middle,'text').some(t=>t.text==='West'));
  }
});
