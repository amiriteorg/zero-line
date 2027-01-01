import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {vector} from '../src/motion/svg.js';
import {choices} from '../src/motion/data.js';
import {suggestion} from '../src/suggest.js';

const project=(kind,text)=>({options:{kind},table:parseTable(text),title:'Measurements',source:'Study'});
const draw=(kind,text,time)=>frame(prepare(project(kind,text)),390,720,{time,still:true});
const samples={
  distribution:'Sample,Seconds\nA,0\nB,4\nC,4\nD,8\nE,8\nF,10',
  rank:'Team,2020,2021,2022\nRed,1,7,5\nBlue,8,2,5\nGold,9,3,7',
  waterfall:'Step,Change\nOpening,100\nSales,30\nCosts,-50\nClosing,80',
  pyramid:'Age,Year,Women,Men\n0–9,2020,50,20\n10–19,2020,32,31\n0–9,2021,61,23\n10–19,2021,33,38',
  places:'City,Latitude,Longitude,Count\nHill,30,0,9\nVale,40,50,1'
};
for(const [kind,text] of Object.entries(samples)){
  test(kind+' is offered on suitable data and refused on incompatible data',()=>{
    const p=project(kind,text);
    assert.ok(choices(p.table).includes(kind));
    assert.equal(suggestion(p.table)[0],kind);
    assert.ok(!prepare(project(kind,'Name,Value\nA,1\nB,2')));
    assert.ok(!/NaN|Infinity|undefined/.test(vector(draw(kind,text))));
  });
}
test('a histogram accounts for both edges and repeated values, with an exact median',()=>{
  const f=draw('distribution',samples.distribution);
  assert.deepEqual(f.items.filter(t=>t.role==='sample').map(t=>t.record[0]).sort(),[0,1,2,3,4,5]);
  assert.match(f.items.find(t=>t.role==='median').label,/6/);
});
test('ties share a rank, and the leading team is at the top',()=>{
  const f=draw('rank',samples.rank,2);
  assert.deepEqual(f.targets.filter(t=>t.time===2).sort((a,b)=>a.index-b.index).map(t=>t.value),[2,2,1]);
});
test('waterfall carries the running balance and checks stated totals',()=>{
  const f=draw('waterfall',samples.waterfall);
  assert.deepEqual(f.items.filter(t=>t.role==='bridge').map(t=>t.record.slice(1)),[[0,100],[100,130],[130,80],[0,80]]);
  assert.ok(!prepare(project('waterfall',samples.waterfall.replace('80','90'))));
  const subtotal=draw('waterfall',samples.waterfall.replace('Costs,-50','Interim,130\nCosts,-50'));
  assert.deepEqual(subtotal.items.filter(t=>t.role==='bridge').map(t=>t.record.slice(1)),[[0,100],[100,130],[0,130],[130,80],[0,80]]);
});
test('male counts stay at left and women at right, regardless of column order',()=>{
  for(const time of [0,.5,1]){
    const f=draw('pyramid',samples.pyramid,time);
    const [men,women]=['male','female'].map(role=>f.items.find(t=>t.role===role&&t.record[0]===0));
    assert.ok(men.x+men.width<=f.w/2&&women.x>=f.w/2);
    assert.ok(Math.abs(men.width/women.width-(20+3*time)/(50+11*time))<1e-6);
  }
});
test('place circles have proportional area and reject impossible coordinates',()=>{
  const f=draw('places',samples.places);
  const dots=f.items.filter(t=>t.role==='place-dot');
  assert.equal(dots.length,2);
  assert.ok(Math.abs((dots[0].r/dots[1].r)**2-9)<1e-6);
  assert.ok(!prepare(project('places',samples.places.replace('30,0','91,0'))));
  assert.ok(prepare(project('places','City,People\nParis,30\nLondon,40')));
  assert.ok(!prepare(project('places','City,People\nParis,30\nUnknown,40')));
});

for(const kind of Object.keys(samples)){
  test(kind+' draws 30 irregular tables at four widths and in both themes',()=>{
    for(let i=0;i<30;i++){
      const n=3+i%11;
      const x=i%3?i:0;
      const label=j=>'Ø '+j+' '+('wide '.repeat(i%4));
      const rows=Array.from({length:n},(_,j)=>({
        distribution:[label(j),j%3===0?-x:x*j],
        rank:[label(j),x-j,j,x,j%2],
        waterfall:[label(j),j%2?j:-j],
        pyramid:[j*10+'–'+(j*10+9),x+j,30-j],
        places:[label(j),-90+j*14,180-i*12,j+x]
      })[kind].join(','));
      const header={distribution:'Sample,Hours',rank:'Team,1992,2010,2011,2025',waterfall:'Step,Change',
        pyramid:'Age,Male,Female',places:'City,Lat,Lon,Size'}[kind];
      const plan=prepare(project(kind,[header,...rows].join('\n')));
      assert.equal(plan?.data.series.length,n+Number(kind==='waterfall'));
      for(const w of [320,390,768,1440]) for(const night of [true,false]){
        const f=frame(plan,w,720,{night,still:i%2===0,time:i%3===0?.5:undefined});
        assert.doesNotMatch(vector(f),/NaN|Infinity|undefined/);
        for(const t of f.items.filter(t=>t.type==='rect')){
          assert.ok(t.width>=0&&t.height>=0&&t.x>=0&&t.x+t.width<=w);
        }
      }
    }
  });
}

test('mismatched columns, incomplete observations and overlapping bands are refused',()=>{
  for(const [kind,text] of [
    ['rank',samples.rank.replace('1,7','1,')],
    ['rank',samples.rank.replace('Gold','Red')],
    ['places',samples.places.replace('40,50','40,181')],
    ['pyramid',samples.pyramid.replaceAll('10–19','9–19')],
    ['pyramid',samples.pyramid.replace('32,31','32,')],
    ['distribution',samples.distribution.replace('C,4','C,')],
    ['waterfall',samples.waterfall.replace('30','')]
  ]) assert.equal(prepare(project(kind,text)),undefined,kind);
});
