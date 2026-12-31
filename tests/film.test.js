import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {sequence} from '../src/film/sequence.js';
import {width} from '../src/motion/scene.js';
import {examples} from '../scripts/proof/motion-examples.mjs';

const table=parseTable('Year,North,South\n2020,20,10\n2021,40,10\n2022,60,10');
const chart={table,title:'North tripled in two years',sentence:'South held steady at ten.',
  source:'Example counts',options:{kind:'bars',night:false}};
const sizes=[[1080,1920],[1080,1350],[1080,1080],[1920,1080]];

test('a short bar chart uses the height of a vertical film',()=>{
  const film=sequence([chart],1080,1920);
  const scene=film.picture(150);
  const bars=scene.items.filter(t=>t.role==='bars');
  assert.equal(bars.length,2);
  assert.ok(scene.bottom>scene.h*.77);
  assert.ok(bars.every(t=>t.height>=45));
});

test('the frame number determines the drawing, even when seeking backwards',()=>{
  const film=sequence([chart],1920,1080);
  assert.equal(film.frames,300);
  const first=film.picture(135);
  assert.equal(first.time,.5);
  assert.match(first.items.find(t=>t.role==='year').label,/Interpolated.*2020–2021/);
  assert.equal(film.picture(299).time,2);
  assert.deepEqual(film.picture(135).items,first.items);
  assert.equal(film.picture(0).time,0);
});

test('a three-step story holds the selected years and hides partial scales during cuts',()=>{
  const steps=[2021,2020,2022].map(year=>({...chart,moment:{year}}));
  const film=sequence(steps,1080,1080);
  assert.equal(film.frames,900);
  for(const [i,n] of [0,450,899].entries()){
    const f=film.picture(n);
    assert.equal(f.when,steps[i].moment.year);
    assert.equal(f.grow,1);
  }
  for(const n of [294,300,306,594,600,606]){
    const f=film.picture(n);
    assert.ok(f.grow<1);
    assert.ok(f.items.filter(t=>['grid','axis','value'].includes(t.role)).every(t=>t.opacity===0));
  }
  const extended=sequence([{...chart,sentence:'Read this slowly. '.repeat(15)},chart],1080,1920);
  assert.equal(extended.frames,30*(10+1+Math.ceil(50/3)));
});

test('every motion example keeps its captions and source inside all four sizes',()=>{
  for(const project of [...examples,chart]) for(const [w,h] of sizes){
    const film=sequence([project],w,h);
    for(const n of [0,Math.floor(film.frames*.49),film.frames-1]){
      const f=film.picture(n);
      assert.ok(Math.abs(f.w/f.h-w/h)<.00001);
      const captions=f.items.filter(t=>['title','sentence','subtitle','credit','year'].includes(t.role));
      assert.ok(captions.some(t=>t.role==='credit'));
      for(const item of captions){
        const span=width(item.label,item.size,item.mono);
        const x=item.align==='end'?item.x-span:item.x;
        assert.ok(x>=0&&x+span<=f.w&&item.y>=item.size/2&&item.y+item.size/2<f.h,item.label);
      }
    }
  }
});

test('a chart too tall for a film is explained instead of cropped',()=>{
  const rows=Array.from({length:90},(_,i)=>'Area '+i+','+i);
  const table=parseTable(['Region,People',...rows].join('\n'));
  assert.throws(()=>sequence([{...chart,table}],1080,1080),/fewer rows/);
});
