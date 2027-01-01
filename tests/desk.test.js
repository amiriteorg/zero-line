import assert from 'node:assert/strict';
import test from 'node:test';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {readerTable} from '../src/table.js';
import {readFileSync} from 'node:fs';

const sample='District,Value,Low,High\nA,13,10,16\nB,5,4,8\nC,17,15,20\nD,3,4,2';
const chart=(kind,options={},text=sample)=>({table:parseTable(text),options:{kind,metric:1,...options},title:'Totals'});
const view=p=>frame(prepare(p),390,780,{still:true});
const items=(p,role)=>view(p).items.filter(t=>t.role===role);

test('a subset retains the source columns and selected series precision',()=>{
  const p=chart('lines',{hiddenSeries:['Low'],highlight:'High',formats:{3:{unit:'km',digits:2,round:5}}});
  const f=view(p);
  assert.deepEqual(f.data.series.map(s=>s.name),['Value','High']);
  assert.equal(p.table.columns.length,4);
  assert.equal(f.data.series[f.focus].name,'High');
  assert.ok(f.items.some(t=>t.label==='0.00 km'));
});
test('combine small categories without losing their sum, order by input or amount',()=>{
  for(const kind of ['bars','vertical']){
    const p=chart(kind,{barOrder:'input',groupBelow:6,remainder:'Rest'});
    const f=view(p);
    assert.deepEqual(f.data.series.map(s=>s.name),['A','C','Rest']);
    assert.equal(f.data.series.reduce((n,s)=>n+s.values[0],0),38);
    assert.deepEqual(items(p,'name').sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>t.label),['A','C','Rest']);
    p.options.barOrder='ascending';
    assert.deepEqual(items(p,'name').sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>t.label),['Rest','A','C']);
  }
});
test('uncertainty includes upper and lower bounds on both axes, skipping reversed pairs',()=>{
  for(const kind of ['bars','vertical']){
    const p=chart(kind,{whiskerLow:2,whiskerHigh:3,highlight:'B'});
    const f=view(p);
    assert.equal(f.data.series[f.focus].name,'B');
    const spans=items(p,'whisker');
    assert.equal(spans.length,3);
    const length=t=>Math.hypot(...t.points[0].map((x,i)=>x-t.points[1][i]));
    const [a,b]=spans.sort((a,b)=>a.record[0]-b.record[0]);
    assert.ok(Math.abs(length(a)/length(b)-6/4)<1e-6);
  }
});
test('guide uses the mean or a specified target and includes it in the scale',()=>{
  const p=chart('bars',{barGuide:'mean'});
  assert.equal(items(p,'benchmark')[0].label,'Average  9.5');
  Object.assign(p.options,{barGuide:'target',target:82});
  assert.ok(prepare(p).scale.max>=82);
  assert.equal(items(p,'benchmark')[0].label,'Target  82');
});
test('reader groups adjoining headings, formats fields and highlights a category',()=>{
  const p=chart('table',{headers:{2:'Range',3:'Range'},highlight:'B',formats:{1:{unit:'km',digits:2,round:5}}});
  const html=readerTable(p,false);
  assert.match(html,/scope="colgroup" colspan="2">Range/);
  assert.match(html,/class="highlight"><th scope="row">B/);
  assert.match(html,/15.00 km/);
  assert.equal(p.table.rows[0][1],13);
});
test('selected map labels include value and can move independently of the shape',()=>{
  const p=chart('map',{mapLabels:[{name:'France',x:0,y:0}]},'Country,Value\nFrance,13\nItaly,80');
  p.features=JSON.parse(readFileSync('maps/countries-110m.geojson')).features;
  const before=items(p,'pin');
  assert.equal(before[0].label,'France  13');
  p.options.mapLabels[0].x=7;
  assert.ok(items(p,'pin')[0].x>before[0].x);
});

test('review reports median, mean and missing entries without treating blanks as zero',async()=>{
  const {summary}=await import('../src/display.js');
  assert.deepEqual(summary([13,5,17,3,null]),{min:3,max:17,median:9,mean:9.5,n:4,missing:1});
});
