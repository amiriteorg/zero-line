import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {sequence} from '../src/film/sequence.js';
import {width} from '../src/motion/scene.js';
import {stories,source} from '../scripts/proof/story-examples.mjs';
import {example,examples} from '../scripts/proof/motion-examples.mjs';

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
  const first=film.picture(75);
  assert.equal(first.time,.5);
  assert.match(first.items.find(t=>t.role==='year').label,/Interpolated.*2020–2021/);
  assert.equal(film.picture(299).time,2);
  assert.deepEqual(film.picture(75).items,first.items);
  assert.equal(film.picture(0).time,0);
});

test('single chart starts within 1.5 s, spends most frames moving and holds the last year for three seconds',()=>{
  const film=sequence([chart],1080,1080);
  const times=Array.from({length:film.frames},(_,i)=>film.picture(i).time);
  assert.ok(times.findIndex(t=>t>0)<=45);
  assert.ok(new Set(times).size>film.frames/2);
  assert.equal(times.filter(t=>t===2).length,90);
});

test('same-table cuts travel both ways and reading time grows with word count',()=>{
  const steps=[2021,2020,2022].map(year=>({...chart,moment:{year}}));
  const film=sequence(steps,1080,1080);
  const times=Array.from({length:film.frames},(_,i)=>film.picture(i).time);
  assert.equal(film.frames,3*120+3*18);
  assert.deepEqual([times[0],times[138],times.at(-1)],[1,0,2]);
  assert.ok(times[129]===.5&&times[285]===1.5);
  const extended=sequence([{...chart,sentence:'Read this slowly. '.repeat(15)},chart],1080,1920);
  assert.equal(extended.frames,30*(4+Math.ceil(50/3)));
});

const wind=stories[0].steps.map((s,i)=>({...s,source,options:{kind:i?'lines':'bars',highlight:s.highlight},
  moment:{year:s.year},table:parseTable(stories[0].steps[0].data)}));

test('every line endpoint stays on the straight segment between the printed years, across both passages',()=>{
  const film=sequence(wind,1080,1920);
  assert.equal(film.frames,1110);
  for(const [first,last,offset] of [[240,492,0],[672,870,14]]){
    for(let n=first;n<=last;n++){
      const index=offset+(n-first)/18;
      const scene=film.picture(n);
      const axis=scene.items.filter(t=>t.role==='axis');
      const ticks=scene.items.filter(t=>t.role==='tick');
      const x=ticks[0].x+index/25*(ticks.at(-1).x-ticks[0].x);
      const y=v=>axis[0].y+v/Number(axis.at(-1).label)*(axis.at(-1).y-axis[0].y);
      const lines=scene.items.filter(t=>t.role==='series');
      assert.equal(lines.length,3);
      for(const path of lines){
        const column=path.record[0]+1;
        const a=wind[0].table.rows[Math.floor(index)][column];
        const b=wind[0].table.rows[Math.ceil(index)][column];
        const value=a+(index%1)*(b-a);
        const [px,py]=path.points.at(-1);
        assert.ok(Math.hypot(x-px,y(value)-py)<.00001,[n,column,px,py,x,y(value)].join());
      }
      assert.equal(scene.items.some(t=>t.role==='year'&&/Interpolated/.test(t.label)),!Number.isInteger(index));
      assert.equal(scene.grow,1);
    }
  }
  assert.equal(film.picture(672).focus,0);
  assert.equal(film.picture(870).focus,2);
});

test('changing tables crossfades complete bars without moving them to zero',()=>{
  const different={...chart,table:parseTable('Year,North,South\n2020,15,12\n2022,33,22')};
  const film=sequence([chart,different],1080,1080);
  const bars=n=>film.picture(n).items.filter(t=>t.role==='bars');
  assert.equal(film.frames,270);
  const middle=bars(135);
  assert.deepEqual(middle.map(b=>b.width),[...bars(0),...bars(269)].map(b=>b.width));
  assert.ok(middle.every(t=>t.opacity>0&&t.opacity<1));
  assert.ok(film.picture(135).items.filter(t=>t.type==='text').every(t=>t.opacity===0));
});

test('film labels stay at reading size and consecutive line plots share their scale',()=>{
  for(const [w,h] of sizes){
    const film=sequence(wind,w,h);
    const frames=[0,492,672,771,870].map(n=>film.picture(n));
    const axis=f=>f.items.filter(t=>t.role==='axis').map(t=>[t.x,t.y]);
    assert.deepEqual(axis(frames[1]),axis(frames.at(-1)));
    for(const f of frames){
      for(const t of f.items.filter(t=>t.type==='text')){
        const pixels=t.size*(w>h?844:390)/f.w;
        assert.ok(pixels>=(t.role==='name'?13:11),[w,h,t.label,pixels].join());
      }
    }
  }
});

test('every motion example keeps its captions and source inside all four sizes',()=>{
  const opening=example('lines','wind-and-solar-by-year','Denmark leads Europe in wind and solar','Share of electricity from wind and solar, 2000–2025',true);
  for(const project of [...examples,chart,opening]) for(const [w,h] of sizes){
    const film=sequence([project],w,h);
    for(const n of [0,Math.floor(film.frames*.49),film.frames-1]){
      const f=film.picture(n);
      assert.ok(Math.abs(f.w/f.h-w/h)<.00001);
      const labels=f.items.filter(t=>t.type==='text');
      for(const t of labels){
        const name=project.table.columns.some(c=>c.name===t.label&&!/^\d{4}$/.test(c.name))||t.role==='name';
        assert.ok(t.size>=(name?13:11),[project.options.kind,t.label,t.size].join());
      }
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
