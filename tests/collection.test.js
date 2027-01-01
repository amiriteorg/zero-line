import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {collection} from '../scripts/collection.mjs';
import {galleryProject} from '../src/gallery/project.js';
import {prepare,frame} from '../src/motion/frame.js';
import {journey} from '../src/story/travel.js';
import {readProject} from '../src/project.js';

const archived=JSON.parse(readFileSync('tests/previous-examples.json','utf8'));
const previous=(id,i=0)=>galleryProject(archived.find(item=>item.id===id),false,i);
const html=readFileSync('examples/gallery.html','utf8');
const read=name=>readFileSync('examples/'+name+'.csv','utf8').trim().split('\n').slice(1).map(s=>s.split(','));
const file=name=>read('data/'+name);
const find=(id,i=0)=>galleryProject(collection.find(item=>item.id===id),false,i);

test('nine examples have unique views and three stories keep the same marks',()=>{
  assert.equal(collection.length,9);
  assert.equal(collection.filter(item=>item.steps.length===2).length,3);
  assert.equal(new Set(collection.flatMap(item=>item.steps.map(s=>s.kind))).size,12);
  assert.ok(Buffer.byteLength(html)<2000000);
  assert.doesNotMatch(html,/localStorage|<script src=|<link rel="stylesheet"/);
  for(const entry of collection){
    const scenes=entry.steps.map((step,i)=>{
      const p=readProject(JSON.stringify(galleryProject(entry,true,i)));
      assert.ok(html.includes('<h2>'+p.title+'</h2>'),p.title);
      assert.ok(p.options.description);
      assert.match(p.source,/CC BY 4.0|Public domain/);
      assert.match(p.source,/202[67]/);
      return frame(prepare(p),390,450,{dense:true,story:true,still:true});
    });
    if(scenes.length===1) continue;
    const marks=journey(...scenes)(.5).items.filter(t=>t.role==='flight');
    assert.equal(marks.length,scenes[0].data.series.length,entry.id);
  }
});

test('life expectancy rank and gap use the unrounded observations',()=>{
  const data=file('life');
  const rank=i=>data.slice().sort((a,b)=>+b.at(i)-a.at(i));
  assert.equal(rank(1)[5][0],'South Korea');
  assert.equal(rank(-1)[2][0],'South Korea');
  assert.ok(rank(-1)[0].at(-1)-rank(-1)[2].at(-1)<.5);
  assert.match(previous('life').title,/sixth to third/);
  const all=file('oecd');
  assert.equal(all.length,38);
  const order=i=>all.slice().sort((a,b)=>+b.at(i)-a.at(i));
  assert.equal(order(1)[35][0],'South Korea');
  assert.equal(order(-1)[5][0],'South Korea');
  assert.ok(order(-1)[0].at(-1)-order(-1)[2].at(-1)<.5);
  assert.match(find('life').title,/36th to sixth/);
  assert.match(find('life',1).title,/half a year/);
});

test('annual temperature, age shares, fertility and the urban crossover match the source series',()=>{
  const [year,temperature]=file('temperature').sort((a,b)=>b[1]-a[1])[0];
  assert.equal(year,'2024');
  assert.equal(+temperature,1.28);
  assert.ok(find('heat').title.includes(year));
  const oldest=file('japan').find(([age,y])=>age==='80+'&&y==='2025');
  assert.equal(Math.round(+oldest[3]),13);
  assert.match(find('age').title,/13%.*80/);
  const [,a,b]=file('births').find(r=>r[0]==='South Korea');
  assert.ok(a>1&&b<1);
  assert.deepEqual(find('births').table.rows.find(row=>row[0]==='South Korea'),['South Korea',5.994,0.748]);
  assert.equal(file('fertility').length,216);
  assert.equal(file('fertility').filter(([,a,b])=>+a>+b).length,215);
  assert.equal(find('births').table.rows.length,216);
  assert.match(find('births').title,/below one/);
  assert.equal(file('cities').find(r=>+r[1]>50)[0],'2007');
  assert.match(find('cities').title,/2007/);
});

test('solstice daylight from latitude agrees within rounding for all five places',()=>{
  for(const [city,lat] of file('latitude')){
    // sin(altitude) = 0 at the horizon. Solve for hour angle.
    const phi=+lat*Math.PI/180;
    const delta=23.44*Math.PI/180;
    const fraction=Math.acos(-Math.sin(phi)*Math.sin(delta)/(Math.cos(phi)*Math.cos(delta)))/Math.PI;
    const [,dec,jun]=previous('sun',1).table.rows.find(r=>r[0]===city);
    assert.ok(Math.abs(jun-fraction*24)<=.05);
    assert.equal(dec+jun,24);
    if(city==='Reykjavik') assert.ok(jun>20);
    if(city==='Nairobi') assert.ok(Math.abs(dec-jun)<.3);
  }
  assert.match(previous('sun').title,/over 20/);
});

test('rail distance, electricity bridge and emissions claims agree with the separate files',()=>{
  const rail=file('rail');
  assert.ok(rail.find(r=>r[0]==='2019')[1]>2*rail[0][1]);
  assert.match(find('trains').title,/doubled by 2019/);
  const power=read('denmark-by-source');
  const change=i=>power.at(-1)[i]-power[0][i];
  assert.ok(-change(7)>change(1));
  assert.equal(String(find('power').table.rows.at(-1)[0]),'2025');
  assert.equal(find('power').table.rows.at(-1)[1],Number(power.at(-1).slice(1).reduce((sum,x)=>sum+Number(x),0).toFixed(2)));
  const carbon=read('carbon');
  const value=name=>+carbon.find(r=>r[0]===name)[2];
  assert.ok(value('Poland')/value('Sweden')>16);
  const sorted=carbon.map(r=>+r[2]).sort((a,b)=>a-b);
  assert.equal(sorted.length,40);
  assert.equal((sorted[19]+sorted[20])/2,236);
  assert.match(find('carbon').title,/over 16/);
  assert.match(find('carbon',1).title,/236 grams/);
});

test('each earthquake travels from its published coordinates to its own magnitude',()=>{
  const data=file('earthquakes');
  assert.equal(data.length,100);
  assert.equal(new Set(data.map(r=>r[4])).size,100);
  assert.equal(data.filter(r=>+r[3]>=9).length,5);
  assert.ok(data.every(r=>+r[3]>=8&&+r[0].slice(0,4)>=1900));
  const map=find('quakes').table.rows;
  const bins=find('quakes',1).table.rows;
  assert.equal(map.length,100);
  for(const [i,[date,lat,lon,mag]] of data.entries()){
    assert.deepEqual(map[i].slice(1),[+lat,+lon,+mag]);
    assert.deepEqual(bins[i],[map[i][0],+mag]);
    assert.ok(map[i][0].includes(date.slice(0,10)));
  }
  assert.match(find('quakes',1).title,/five.*9/i);
});

test('all named subjects in the headlines are labelled in the drawings',()=>{
  assert.ok(html.includes('Japan<span class="kind">'));
  const subjects={
    life:['South Korea'],
    age:['Women','80+'],
    power:['Coal','Wind','2025'],
    births:['South Korea'],
    carbon:['Poland','Sweden'],
    trains:['UK'],
    cities:['Urban']
  };
  for(const [id,names] of Object.entries(subjects)){
    const plan=prepare(find(id));
    for(const w of [320,330,390,768,1440]){
      const f=frame(plan,w,w<500?430:640,{story:true,still:true,dense:true});
      const labels=f.items.filter(t=>t.type==='text').map(t=>t.label);
      for(const name of names) assert.ok(labels.includes(name),id+' '+name+' '+w);
      if(id==='life'){
        assert.equal(f.items.filter(t=>t.role==='rank').length,38);
        const focus=plan.data.series.findIndex(s=>s.name==='Switzerland');
        const selected=frame(plan,w,f.h,{story:true,still:true,dense:true,focus});
        const names=selected.items.filter(t=>t.type==='text').map(t=>t.label);
        assert.ok(names.includes('Switzerland')&&names.includes('South Korea'),'selection retains the headline subject at '+w);
      }
      if(id==='births') assert.equal(f.items.filter(t=>t.role==='observation').length,432);
    }
  }
});

test('the same five epicentres stand out on the Pacific map and in the bins',()=>{
  const values=file('earthquakes').map(row=>Number(row[3]));
  const expected=values.flatMap((v,i)=>v>=9?[i]:[]);
  assert.equal(expected.length,5);
  for(const [i,role] of ['place-dot','sample'].entries()){
    const f=frame(prepare(find('quakes',i)),390,470,{story:true,still:true});
    const marks=f.items.filter(t=>t.role===role);
    assert.equal(marks.length,100);
    const lit=marks.filter(t=>t.fill===f.c.blue);
    assert.deepEqual(lit.map(t=>t.record[0]).sort(),expected.sort());
    if(i===0){
      assert.ok(!f.items.some(t=>t.label?.includes('Circle area')));
      assert.ok(f.items.some(t=>t.label?.includes('9 or higher')));
      assert.equal(new Set(marks.map(t=>t.r)).size,2);
      assert.ok(lit.every(t=>t.r>marks.find(m=>m.fill!==f.c.blue).r));
    }
  }
});
