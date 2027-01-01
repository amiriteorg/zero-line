import {width} from '../src/motion/scene.js';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moreProject} from '../src/gallery/more.js';
import {prepare,frame} from '../src/motion/frame.js';
import {readProject} from '../src/project.js';

const marks={storms:['thread','equator'],income:['trail','watermark'],seats:['majority','seat'],ice:['minimum','cycle'],power:['route','arrowhead'],co2:['annual','hairline']};
const names={ice:['2012','3.34','2026'],power:['Italy','Switzerland','France'],income:['Oman','37.47','78.38'],co2:['427.35','2025','1958'],storms:['Equator','Haiyan','2013','4,103'],seats:['717','Majority 359','396','Greens/EFA','The Left']};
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

test('both five-year means stay visible at the end, and seats have air between them',()=>{
  const scene=id=>frame(prepare(moreProject(id,readFileSync('examples/seven/'+id+'.csv','utf8'),false)),390,480,{story:true,still:true});
  const seats=scene('seats').items.filter(t=>t.role==='seat');
  for(const [i,t] of seats.entries()){
    for(const other of seats.slice(i+1)) assert.ok(Math.hypot(t.x-other.x,t.y-other.y)>t.r+other.r,'touching seats');
  }
  const scatter=scene('income');
  assert.equal(scatter.items.filter(t=>t.role==='year-dot').length,2);
  assert.ok(scatter.items.some(t=>t.label==='1960–64 · 37.47'));
  assert.ok(scatter.items.some(t=>t.label==='2020–24 · 78.38'));
  assert.equal(scatter.items.find(t=>t.role==='trail').points.length,65);
  assert.equal(seats.filter(t=>t.opacity===1).length,396);
  assert.equal(new Set(seats.map(t=>t.fill)).size,9);
  for(const seat of seats){
    const rgb=seat.fill.slice(1).match(/../g).map(hex=>parseInt(hex,16));
    assert.ok(Math.max(...rgb)*seat.opacity>=85,'night mode hides unselected '+seat.fill);
  }
  const flows=scene('power').items.filter(t=>t.role==='amount').map(t=>t.label);
  assert.deepEqual(flows.sort(),['1.62 TWh','2.53 TWh','21.71 TWh','21.90 TWh','3.24 TWh','4.90 TWh','<0.01 TWh']);
  assert.equal(scene('co2').items.find(t=>t.role==='hairline').points.length,825);
  assert.ok(new Set(scene('ice').items.filter(t=>t.role==='cycle').map(t=>t.opacity)).size>=35);
});

test('electricity flows travel to the destination while the map stays in place',()=>{
  const plan=prepare(moreProject('power',readFileSync('examples/seven/power.csv','utf8'),false));
  const route=grow=>frame(plan,1280,550,{story:true,still:true,grow}).items.find(t=>t.role==='route').points;
  const half=route(.5),whole=route(1);
  assert.deepEqual(half[0],whole[0]);
  assert.ok(half.length<whole.length);
});

test('income frames keep rare low estimates in view and return to 25',()=>{
  const plan=prepare(moreProject('income',readFileSync('examples/seven/income.csv','utf8'),false));
  const draw=time=>frame(plan,390,490,{story:true,still:true,time});
  const axis=f=>f.items.filter(t=>t.role==='axis').map(t=>Number(t.label));
  assert.equal(Math.min(...axis(draw())),25);
  for(let time=0;time<=64;time+=.5){
    const f=draw(time);
    const dots=f.items.filter(t=>t.role==='bubble');
    for(const dot of dots) assert.ok(dot.y+dot.r<=f.bottom&&dot.y-dot.r>=f.top,time+' '+dot.y);
    if(time<64) assert.match(f.items.find(t=>t.role==='value').label,/^\$[\d,]+ · \d+\.\d years$/);
  }
  assert.ok(draw(45).items.some(t=>t.label==='$19,629 · 75.1 years'));
});

test('ice uses the available height on desktop and fits on phones',()=>{
  const plan=prepare(moreProject('ice',readFileSync('examples/seven/ice.csv','utf8'),false));
  for(const [w,h] of [[1440,640],[1250,560],[390,460],[320,520]]){
    const f=frame(plan,w,h,{story:true,still:true});
    const marks=f.items.filter(t=>t.role==='cycle').flatMap(t=>t.points);
    const ys=marks.map(p=>p[1]),xs=marks.map(p=>p[0]);
    assert.ok(Math.max(...ys)-Math.min(...ys)>=Math.min(h,w)*.86,w+' '+(Math.max(...ys)-Math.min(...ys)));
    assert.ok(Math.min(...ys)>0&&Math.max(...ys)<h&&Math.min(...xs)>0&&Math.max(...xs)<w);
    const months=f.items.filter(t=>t.role==='month');
    assert.equal(months.length,12);
    for(const t of months){
      const half=width(t.label,t.size)/2;
      assert.ok(t.x>=half&&t.x<=w-half&&t.y>=t.size/2&&t.y<=h-t.size/2,t.label);
      assert.ok(!marks.some(([x,y])=>Math.abs(x-t.x)<half+2&&Math.abs(y-t.y)<t.size*.6+2),t.label);
    }
  }
});
