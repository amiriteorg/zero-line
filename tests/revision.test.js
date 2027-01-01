import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {publicChart} from '../src/publish.js';
import tables from './tables/seventh.json' with {type:'json'};

function make(csv,kind,options={}){
  return {table:parseTable(csv),options:{kind,...options}};
}
function draw(p,w=600,state={}){
  return frame(prepare(p),w,680,{still:true,...state}).items;
}
const marks=(items,role)=>items.filter(t=>t.role===role);

test('rounding follows the precision of each share, even in a reader',()=>{
  for(const rows of ['A,33%\nB,33%\nC,33%','A,33.2%\nB,33.3%\nC,34%','A,34%\nB,34%\nC,33%']){
    const p=make('Part,Share\n'+rows,'ring');
    assert.ok(prepare(p));
    assert.ok(prepare(publicChart(p)));
  }
  assert.ok(!prepare(make('Part,Share\nA,33.30%\nB,33.30%\nC,33.30%','pie')));
  for(const name of ['thirds','costs']){
    const p=make(tables[name],'pie');
    const parts=marks(draw(p),'slice');
    assert.equal(parts.length,p.table.rows.length);
    assert.ok(Math.hypot(...parts.at(-1).points[(parts.at(-1).points.length-3)/2].map((v,i)=>v-parts[0].points[0][i]))<1e-6);
  }
});

test('seat colours belong to parties, with writer settings taking precedence',()=>{
  const p=make(tables.folketing,'seats');
  assert.equal(new Set(marks(draw(p),'seat').map(t=>t.fill)).size,13);
  const csv='Party,Seats,Colour\nOne,30,#ca2200\nTwo,40,#339900';
  assert.equal(marks(draw(make(csv,'seats')),'seat')[0].fill,'#ca2200');
  assert.equal(marks(draw(make(csv,'seats',{seatColors:{One:'#123456'}})),'seat')[0].fill,'#123456');
});

test('year as background under an uninterrupted grid, and circular interpolation',()=>{
  const project=make(tables.gap,'scatter');
  assert.deepEqual(prepare(project).data.years,[1960,1980,2000,2020]);
  const plot=draw(project);
  const grid=marks(plot,'grid');
  assert.equal(new Set(grid.map(t=>t.points[0][1])).size,grid.length);
  assert.ok(plot.findIndex(t=>t.role==='watermark')<plot.findIndex(t=>t.role==='grid'));
  assert.equal(plot.filter(t=>t.label==='2020').length,1);
  const ring=draw(make(tables.months,'cycle'));
  const series=marks(ring,'cycle')[0].points;
  const {x,y}=marks(ring,'name')[0];
  const r=i=>Math.hypot(series[i][0]-x,series[i][1]-y);
  assert.ok(Math.abs((r(0)+r(16))/2-r(8))<.001);
});

test('local extents and route framing survive narrow and wide exports',()=>{
  for(const w of [320,390,600,900,1440]){
    const flights=draw(make(tables.flights,'globe'),w);
    const near=new Set(marks(flights,'place').map(t=>t.label));
    const pairs=tables.flights.split('\n').slice(1).map(row=>row.split(','));
    const visible=pairs.filter(([a,b])=>near.has(a)&&near.has(b));
    // Counting the routes at every pair of intersecting endpoint horizons
    // gives an upper bound of 1,855,000 passengers for this table.
    assert.equal(visible.reduce((sum,row)=>sum+Number(row[2]),0),1855000);
    assert.equal(marks(flights,'arrowhead').length,5);
    for(const id of ['cities','danish','ride','refugees']){
      const items=draw(make(tables[id],'locator'),w);
      const points=marks(items,'marker');
      assert.ok(points.length>=2,id);
      const span=k=>Math.max(...points.map(p=>p[k]))-Math.min(...points.map(p=>p[k]));
      assert.ok(Math.max(span('x'),span('y'))>Math.min(w,450)*.45,id);
      assert.equal(marks(items,'place').length,{cities:5,danish:5,ride:2,refugees:7}[id],id+' '+w);
    }
  }
  const route=draw(make('From,To,N\n"179,15","-179,15",30','locator'));
  assert.equal(marks(route,'route').length,1);
});
