import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTable} from '../src/data.js';
import {prepare,frame} from '../src/motion/frame.js';
import {vector} from '../src/motion/svg.js';
import {tags} from '../scripts/proof/tools.mjs';

function picture(text,kind='bars',width=390,options={}){
  const plan=prepare({title:'Measurements',options:{kind,...options},table:parseTable(text)});
  return vector(frame(plan,width,width<600?844:800));
}

const labels=svg=>tags(svg,'text').map(t=>t.text);
const number=t=>Number(t.text.replaceAll(',',''));
test('one dozen votes have exact integral ticks, even when values have no decimals',()=>{
  const svg=picture('Name,Votes\nAda,12');
  const bar=tags(svg,'rect','bars')[0];
  const ticks=tags(svg,'text','axis');
  assert.ok(ticks.length>=3);
  for(const t of ticks){
    assert.ok(Number.isInteger(number(t)));
    assert.ok(Math.abs((t.x-bar.x)/bar.width*12-number(t))<.0001,t.text);
  }
});

test('printed tick words agree with measured distances for integer and fractional ranges',()=>{
  const kinds=['lines','area','columns','clusters','vertical','bars','arrows','dots','grouped','zero','scatter'];
  for(const kind of kinds) for(const top of [1,3,6,12,24,52,119,355,738,1624,93000,.012,.12,1.22,2.77]){
    const text='Year,West,East\n2020,0,0\n2021,'+top+','+top;
    const svg=picture(text,kind,1280,{decimals:0});
    const horizontal=['bars','arrows','dots','grouped','zero'].includes(kind);
    const words=tags(svg,'text',kind==='zero'?'tick':'axis');
    const ticks=words.filter(t=>horizontal||t['text-anchor']==='end'&&t.x===words[0].x);
    assert.ok(ticks.length>=2,kind+' '+top);
    const axis=horizontal?'x':'y';
    const a=ticks[0],z=ticks.at(-1);
    const min=number(a),max=number(z);
    assert.ok(Number.isFinite(min)&&max>min,kind+' '+top);
    for(const t of ticks){
      const v=min+(max-min)*(t[axis]-a[axis])/(z[axis]-a[axis]);
      assert.ok(Math.abs(v-number(t))<(max-min)*.00001,kind+' '+top+' '+t.text);
      if(Number.isInteger(top)) assert.ok(Number.isInteger(number(t)),kind+' '+top);
    }
    assert.ok(max>=top,kind+' '+top+' exceeds scale');
  }
});

test('months, days, quarters and ages remain categories below year series',()=>{
  for(const labels of [['Month','January','February'],['Weekday','Monday','Tuesday'],['Quarter','Q1','Q2'],['Age','10','11']]){
    const svg=picture(labels[0]+',2024,2025\n'+labels[1]+',2,3\n'+labels[2]+',4,5','lines',900);
    assert.deepEqual(tags(svg,'text','name').map(t=>t.text).sort(),['2024','2025']);
    assert.equal(tags(svg,'text','year').length,0);
  }
});

test('dated bars keep the supplied spelling and run forwards',()=>{
  for(const [a,b] of [['okt 2024','nov 2024'],['Q1 2024','Q2 2024'],['2024-W10','2024-W11']]){
    const svg=picture('Period,People\n'+b+',70\n'+a+',20','bars',900);
    assert.deepEqual(tags(svg,'text','name').sort((a,b)=>a.y-b.y).map(t=>t.text),[a,b]);
  }
});

test('long charts keep every row in the exported picture',()=>{
  const data='Town,Before,Now\n'+Array.from({length:200},(_,i)=>'Place '+i+','+i+','+(i+1)).join('\n');
  for(const kind of ['bars','grouped','arrows','dots','vertical','clusters','columns','stacked']){
    const svg=picture(data,kind);
    const n=tags(svg,'rect','column').length||tags(svg,'rect',kind).length||tags(svg,'path',kind).length;
    assert.equal(n,['clusters','columns','stacked'].includes(kind)?400:200,kind);
    assert.doesNotMatch(svg,/ of 200</);
  }
});
test('all words of long category names survive a phone export',()=>{
  const name='Jeg cykler på arbejde hver eneste dag';
  for(const kind of ['bars','grouped','arrows','dots','vertical','clusters','columns','stacked']){
    const svg=picture('Answer,Before,After\n'+name+',12,8\nDet ved jeg ikke,3,9',kind,320);
    assert.ok(labels(svg).join(' ').includes(name),kind);
    assert.ok(!svg.includes('…'));
  }
});

test('horizontal scatter ticks locate each plotted point on its supplied x value',()=>{
  for(const top of [1,12,104,47123,.0012,12.25]){
    const svg=picture('Name,Income,Age\nWest,0,45\nEast,'+top+',55','scatter',1280,{decimals:0});
    const words=tags(svg,'text','axis');
    const ticks=words.filter(t=>t.y===words.at(-1).y);
    const a=ticks[0],z=ticks.at(-1);
    const expected=x=>number(a)+(number(z)-number(a))*(x-a.x)/(z.x-a.x);
    assert.ok(ticks.length>=2);
    for(const t of ticks) assert.ok(Math.abs(expected(t.x)-number(t))<top*.00001,t.text);
    for(const dot of tags(svg,'circle','bubble')){
      assert.ok(Math.abs(expected(dot.cx)-JSON.parse(dot['data-record'])[0]*top)<top*.00001);
    }
  }
});

test('money keeps cents across a column, and whole amounts stay whole',()=>{
  const values=text=>tags(picture(text),'text','value').map(t=>t.text).sort();
  assert.deepEqual(values('Name,Budget\nA,$450.50\nB,$1000.00'),['$1,000.00','$450.50']);
  assert.deepEqual(values('Name,Budget\nA,$450.00\nB,$1000.00'),['$1,000.00','$450.00']);
  assert.deepEqual(values('Name,Budget\nA,$450\nB,$1000'),['$1,000','$450']);
  assert.deepEqual(values('Name,Rate,Budget\nA,12.5,450\nB,18.9,1000'),['1,000','450']);
});
test('a change column highlights the largest magnitude, even a loss',()=>{
  const svg=picture('City,Change\nSkagen,-12.75\nAarhus,4.1');
  assert.equal(tags(svg,'text','value').find(t=>t.fill==='#5b8def').text,'-12.75');
});
test('scatter axes fit the observations with air and dots shrink for larger sets',()=>{
  const text='Name,Age,Income\nA,47,74600\nB,49,78300\nC,55,72700\nD,51,80700\nE,57,75700';
  const svg=picture(text,'scatter',1280);
  const words=tags(svg,'text','axis');
  const points=tags(svg,'circle','bubble');
  assert.ok(words.every(t=>number(t)>0));
  assert.equal(points.length,5);
  assert.ok(points.every(t=>+t.r<18));
});
